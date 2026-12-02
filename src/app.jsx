import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {approved,compare,create,handoff,money,readCopy,receiptHTML,recordReply,reply,revise,statuses,unpack} from "./receipts";
import {restore,save,tickets} from "./storage";

const sample = {item:"Transistor radio",condition:"Dial turns, but the speaker crackles.",accessories:"Leather case and wrist strap",quote:"450",note:"Inspect speaker contacts and test the tuning dial."};
function amount(input) {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(input)) throw Error("Use a positive rupee amount or zero, with up to two decimal places.");
  return Math.round(Number(input)*100);
}
function download(ticket) {
  saveFile(receiptHTML(ticket),"text/html;charset=utf-8","Counterfoil-"+ticket.id.slice(0,8)+"-issue-"+ticket.history.length+".html");
}
function saveFile(content,type,filename){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement("a"); a.href=url; a.download=filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function Field({label,name,value="",required=true,limit=400}) {
  return <label>{label}<input name={name} defaultValue={value} maxLength={limit} required={required}/></label>;
}
function NewTicket({commit,pending,cancel}) {
  const [example,setExample]=useState(false);
  const data=example?sample:{};
  return <section className="paper"><div className="caption">INTAKE / SHOP ORIGINAL</div><h2>New repair</h2>
    <button className="link" onClick={()=>setExample(!example)}>{example?"Clear example":"Fill with example repair"}</button>
    <form key={String(example)} onSubmit={e=>{e.preventDefault(); const f=Object.fromEntries(new FormData(e.currentTarget));commit(()=>create(f.item,f.condition,f.accessories,amount(f.quote),f.note),0)}}>
      <Field label="Item" name="item" value={data.item} limit={90}/><Field label="Condition at drop-off" name="condition" value={data.condition}/>
      <Field label="Accessories left with item" name="accessories" value={data.accessories} required={false}/>
      <Field label="Estimate (₹)" name="quote" value={data.quote}/><Field label="Work requested" name="note" value={data.note}/>
      <div className="actions"><button disabled={pending}>Issue receipt</button>{cancel&&<button type="button" className="light" onClick={cancel}>Cancel</button>}</div></form></section>;
}
function Share({url,label}) {
  const [message,setMessage]=useState("");
  const field=useRef(null);
  async function copyLink(){
    try{await navigator.clipboard.writeText(url);setMessage("Copied. Send the link directly to the recipient.")}
    catch{field.current.focus();field.current.select();setMessage("Link selected. Use your device’s copy command.")}
  }
  return <div className="share"><label>{label}<input ref={field} readOnly value={url} onFocus={e=>e.target.select()}/></label>
    <button className="light" onClick={copyLink}>Copy link</button><small role="status">{message||"Anyone with this link can read its contents."}</small></div>
}
function Customer({ticket}){
  const [answer,setAnswer]=useState(null),[error,setError]=useState("");
  const last=ticket.history.at(-1);
  return <><header><strong>Counterfoil</strong><span>Customer copy</span></header><main>
    <section className="paper carbon"><div className="caption">CLAIM CF / {ticket.id.slice(0,8)} · ISSUE {ticket.history.length}</div>
    <h1>{ticket.item}</h1><p>{ticket.condition}</p><p>Accessories · {ticket.accessories||"None recorded"}</p>
    <div className="quote"><span>{last.status} · Estimate</span><strong>{money(last.quote)}</strong></div>
    <ol>{ticket.history.map(r=><li key={r.key}>{r.decision?"Customer · ":""}{r.note} · {money(r.quote)}</li>)}</ol>
    <button onClick={()=>download(ticket)}>Save offline copy</button></section>
    {last.status!=="Collected"&&<section className="panel"><h2>Respond to the shop</h2>
    {answer?<><Share label="Send this response link to the shop" url={handoff("reply",answer)}/><button className="link" onClick={()=>setAnswer(null)}>Edit response</button></>:
    <form onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));try{setAnswer(reply(ticket,f.decision,f.note||("I approve the "+money(last.quote)+" estimate.")));setError("")}catch(err){setError(err.message)}}}>
    <label>Your decision<select name="decision" onChange={e=>{e.currentTarget.form.elements.note.required=e.target.value==="question"}}><option value="approved">Approve this estimate</option><option value="question">Ask a question</option></select></label>
    <Field label="Message to the shop" name="note" required={false}/><button>Create response link</button></form>}{error&&<p role="alert">{error}</p>}</section>}
    </main></>;
}
function Desk({ticket,commit,pending}) {
  const [mode,setMode]=useState(""),[copy,setCopy]=useState(null),[problem,setProblem]=useState("");
  const last=ticket.history.at(-1), issue=ticket.history.length;
  const input=useRef(null);
  async function importFile(file){
    if (!file) return;
    try {if(file.size>1000000)throw Error("Choose a receipt under 1 MB.");setCopy(readCopy(await file.text()));setProblem("")}
    catch(err){setProblem(err.message);setCopy(null)}
  }
  const previous=copy?.history.at(-1);
  return <><div className="pair"><section className="paper original"><div className="caption">SHOP ORIGINAL <span>ISSUE {issue}</span></div>
    <h2>{ticket.item}</h2><code>CF / {ticket.id.slice(0,8).toUpperCase()}</code>
    <dl><dt>Received condition</dt><dd>{ticket.condition}</dd><dt>Accessories</dt><dd>{ticket.accessories||"None recorded"}</dd></dl>
    <div className="quote"><span>Current estimate</span><strong>{money(last.quote)}</strong></div>
    <p className="status">{last.status} · {approved(ticket)?"Estimate approved":"Awaiting approval"}</p></section>
    <section className="paper carbon"><div className="caption">CUSTOMER COUNTERFOIL</div><h2>Take your copy.</h2>
    <p>Keep the terms as they stand today. This receipt opens offline and stays the same when the shop updates its record.</p>
    <Share key={last.key} label="Customer handoff link" url={handoff("receipt",ticket)}/>
    <button onClick={()=>download(ticket)}>Save customer copy</button><small>HTML receipt · Issue {issue}</small>
    </section></div>
    <section className="panel"><div className="sectionhead"><h2>Repair history</h2>{last.status!=="Collected"&&<button className="light" onClick={()=>setMode(mode?"":"edit")}>{mode?"Cancel update":"Update repair"}</button>}</div>
    {mode&&<form onSubmit={async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));if(await commit(()=>revise(ticket,f.status,amount(f.quote),f.note),issue))setMode("")}}>
      <label>Repair stage<select name="status" defaultValue={last.status}>{statuses.slice(statuses.indexOf(last.status),statuses.indexOf(last.status)+2).map(s=><option key={s}>{s}</option>)}</select></label>
      <Field name="quote" label="Estimate (₹)" value={last.quote/100}/><Field name="note" label="What changed and why?"/><button disabled={pending}>Save new issue</button></form>}
    {[...ticket.history].reverse().map((r,i)=><article className="event" key={issue-i}><b>{String(issue-i).padStart(2,"0")}</b><div><strong>{r.decision==="approved"?"Customer approved":r.decision==="question"?"Customer question":r.status} · {money(r.quote)}</strong><p>{r.note}</p><small>{new Date(r.at).toLocaleString()}</small></div></article>)}</section>
    <section className="panel"><div className="sectionhead"><h2>Compare a copy</h2><button className="light" onClick={()=>input.current.click()}>Open customer file</button></div>
    <input aria-label="Customer receipt file" type="file" accept=".html" ref={input} hidden onChange={e=>{importFile(e.target.files[0]);e.target.value=""}}/>
    {problem&&<p role="alert">{problem}</p>}{copy?<div aria-live="polite"><h3>{compare(ticket,copy)}</h3><p>Customer · {copy.item} · Issue {copy.history.length} · {previous.status} · {money(previous.quote)}</p><p>Shop · {ticket.item} · Issue {issue} · {last.status} · {money(last.quote)}</p>{compare(ticket,copy)==="Customer has an earlier copy"&&ticket.history.slice(copy.history.length).map((r,i)=><p key={i}>Issue {copy.history.length+i+1} · {r.note}</p>)}</div>:<p>Open a previously saved receipt to see whether the shop’s terms have changed.</p>}</section></>;
}
function App(){
  const [route,setRoute]=useState(()=>parseRoute());
  useEffect(()=>{const changed=()=>setRoute(parseRoute());window.addEventListener("hashchange",changed);return ()=>window.removeEventListener("hashchange",changed)},[]);
  const [list,setList]=useState([]),[selected,setSelected]=useState(""),[adding,setAdding]=useState(false),[loaded,setLoaded]=useState(false),[error,setError]=useState(""),[pending,setPending]=useState(false);
  useEffect(()=>{tickets().then(rows=>{setList(rows);setSelected(rows[0]?.id||"");setLoaded(true)}).catch(()=>setError("Local storage could not open. Allow this site to store repair receipts and reload."))},[]);
  const ticket=list.find(t=>t.id===selected);
  const backupInput=useRef(null);
  const [backupStatus,setBackupStatus]=useState("");
  async function loadBackup(file){
    if(!file)return;
    try{if(file.size>10000000)throw Error("The backup exceeds 10 MB.");await restore(JSON.parse(await file.text()));
      const rows=await tickets();setList(rows);setSelected(rows[0]?.id||"");setAdding(false);setBackupStatus("Register restored.");setError("")}
    catch(e){setError(e.message);setBackupStatus("")}
  }
  async function commit(make,prev){
    if(pending)return false;
    setPending(true);setError("");
    try{const t=make();await save(t,prev);setList(await tickets());setSelected(t.id);setAdding(false);return true}
    catch(e){setError(e.message);return false}finally{setPending(false)}
  }
  if(route?.kind==="receipt")return <Customer key={route.data.history.at(-1).key} ticket={route.data}/>;
  if(route?.kind==="invalid")return <main><h1>Invalid handoff link</h1><a href="#">Open repair desk</a></main>;
  if(route?.kind==="reply"){
    const r=route.data, target=list.find(t=>t.id===r?.id);
    let next=null, problem="";
    if(target){try{next=recordReply(target,r)}catch(e){problem=e.message}}
    return <main><section className="paper"><div className="caption">INCOMING CUSTOMER RESPONSE</div><h1>{target?.item||"Repair desk"}</h1>
    {next?<><p>{r.decision==="approved"?"Customer approves":"Customer asks about"} the {money(target.history.at(-1).quote)} estimate.</p><blockquote>{r.note}</blockquote>
    <button disabled={pending} onClick={async()=>{if(await commit(()=>next,target.history.length))location.hash=""}}>Record response</button></>:<p>{problem||(loaded?"Open this response in the browser that holds the original shop ticket.":"Opening shop records…")}</p>}
    {error&&<p role="alert">{error}</p>} <a href="#">Return to register</a></section></main>;
  }
  return <><header><strong>Counterfoil</strong><span>Repair desk</span></header><main><div className="heading"><div><div className="caption">REPAIR REGISTER</div><h1>The claim book</h1></div>{list.length>0&&<button onClick={()=>setAdding(true)}>New repair</button>}</div>
    {error&&<p className="error" role="alert">{error}</p>}
    {loaded&&<>{list.length>0&&<label className="selectTicket">Open ticket<select value={adding?"":selected} onChange={e=>{setSelected(e.target.value);setAdding(false);setError("")}}>{adding&&<option value="">New repair</option>}{list.map(t=><option key={t.id} value={t.id}>{t.item} · {t.id.slice(0,8)} · {t.history.at(-1).status}</option>)}</select></label>}
    {adding||!ticket?<NewTicket commit={commit} pending={pending} cancel={ticket?()=>setAdding(false):null}/>:<Desk key={ticket.id} ticket={ticket} commit={commit} pending={pending}/>}</>}
    {loaded&&<details className="panel"><summary>Register backup and recovery</summary><p>Save a private backup to move your shop register to another browser. Restoring preserves newer local issues and rejects conflicting histories.</p>
    <div className="actions"><button className="light" onClick={async()=>{try{saveFile(JSON.stringify({format:"counterfoil-register-v1",tickets:await tickets()}),"application/json","counterfoil-register.json")}catch(e){setError(e.message)}}}>Back up register</button>
    <button className="light" onClick={()=>backupInput.current.click()}>Restore backup</button></div><input hidden ref={backupInput} type="file" accept=".json" aria-label="Register backup file" onChange={e=>{loadBackup(e.target.files[0]);e.target.value=""}}/><p role="status">{backupStatus}</p></details>}
    <footer>Shop records are stored in this browser. Back up the register before clearing site data.</footer></main></>
}
function parseRoute(){
  if(!location.hash||location.hash==="#")return null;
  try{return unpack(location.hash)}catch{return {kind:"invalid"}}
}
createRoot(document.getElementById("root")).render(<App/>);
