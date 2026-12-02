import { useRef, useState } from "react";
import { approved, compare, create, handoff, money, readCopy, revise, statuses } from "./receipts";
import { amount, download, Field, Share } from "./forms";
const sample = {
  item: "Transistor radio",
  condition: "Dial turns, but the speaker crackles.",
  accessories: "Leather case and wrist strap",
  quote: "450",
  note: "Inspect speaker contacts and test the tuning dial.",
};
export function NewTicket({ commit, pending, cancel }) {
  const [example, setExample] = useState(false);
  const data = example ? sample : {};
  return (
    <section className="paper">
      <div className="caption">INTAKE / SHOP ORIGINAL</div>
      <h2>New repair</h2>
      <button className="link" onClick={() => setExample(!example)}>
        {example ? "Clear example" : "Fill with example repair"}
      </button>
      <form
        key={String(example)}
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget));
          commit(() => create(f.item, f.condition, f.accessories, amount(f.quote), f.note), 0);
        }}
      >
        <Field label="Item" name="item" value={data.item} limit={90} />
        <Field label="Condition at drop-off" name="condition" value={data.condition} />
        <Field
          label="Accessories left with item"
          name="accessories"
          value={data.accessories}
          required={false}
        />
        <Field label="Estimate (₹)" name="quote" value={data.quote} />
        <Field label="Work requested" name="note" value={data.note} />
        <div className="actions">
          <button disabled={pending}>Issue receipt</button>
          {cancel && (
            <button type="button" className="light" onClick={cancel}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
export function Desk({ ticket, commit, pending }) {
  const [editing, setEditing] = useState(false),
    [copy, setCopy] = useState(null),
    [problem, setProblem] = useState("");
  const last = ticket.history.at(-1),
    issue = ticket.history.length;
  const input = useRef(null);
  async function importFile(file) {
    if (!file) return;
    try {
      if (file.size > 1000000) throw Error("Choose a receipt under 1 MB.");
      setCopy(readCopy(await file.text()));
      setProblem("");
    } catch (err) {
      setProblem(err.message);
      setCopy(null);
    }
  }
  const previous = copy?.history.at(-1);
  const comparison = copy && compare(ticket, copy);
  return (
    <>
      <div className="pair">
        <section className="paper original">
          <div className="caption">
            SHOP ORIGINAL <span>ISSUE {issue}</span>
          </div>
          <h2>{ticket.item}</h2>
          <code>CF / {ticket.id.slice(0, 8).toUpperCase()}</code>
          <dl>
            <dt>Received condition</dt>
            <dd>{ticket.condition}</dd>
            <dt>Accessories</dt>
            <dd>{ticket.accessories || "None recorded"}</dd>
          </dl>
          <div className="quote">
            <span>Current estimate</span>
            <strong>{money(last.quote)}</strong>
          </div>
          <p className="status">
            {last.status} · {approved(ticket) ? "Estimate approved" : "Awaiting approval"}
          </p>
        </section>
        <section className="paper carbon">
          <div className="caption">CUSTOMER COUNTERFOIL</div>
          <h2>Take your copy.</h2>
          <p>
            Keep the terms as they stand today. This receipt opens offline and stays the same when
            the shop updates its record.
          </p>
          <Share key={last.key} label="Customer handoff link" url={handoff("receipt", ticket)} />
          <button onClick={() => download(ticket)}>Save customer copy</button>
          <small>HTML receipt · Issue {issue}</small>
        </section>
      </div>
      <section className="panel">
        <div className="sectionhead">
          <h2>Repair history</h2>
          {last.status !== "Collected" && (
            <button className="light" onClick={() => setEditing(!editing)}>
              {editing ? "Cancel update" : "Update repair"}
            </button>
          )}
        </div>
        {editing && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              if (await commit(() => revise(ticket, f.status, amount(f.quote), f.note), issue))
                setEditing(false);
            }}
          >
            <label>
              Repair stage
              <select name="status" defaultValue={last.status}>
                {statuses
                  .slice(statuses.indexOf(last.status), statuses.indexOf(last.status) + 2)
                  .map((s) => (
                    <option key={s}>{s}</option>
                  ))}
              </select>
            </label>
            <Field name="quote" label="Estimate (₹)" value={last.quote / 100} />
            <Field name="note" label="What changed and why?" />
            <button disabled={pending}>Save new issue</button>
          </form>
        )}
        {[...ticket.history].reverse().map((r, i) => (
          <article className="event" key={issue - i}>
            <b>{String(issue - i).padStart(2, "0")}</b>
            <div>
              <strong>
                {r.decision === "approved"
                  ? "Customer approved"
                  : r.decision === "question"
                    ? "Customer question"
                    : r.status}{" "}
                · {money(r.quote)}
              </strong>
              <p>{r.note}</p>
              <small>{new Date(r.at).toLocaleString()}</small>
            </div>
          </article>
        ))}
      </section>
      <section className="panel">
        <div className="sectionhead">
          <h2>Compare a copy</h2>
          <button className="light" onClick={() => input.current.click()}>
            Open customer file
          </button>
        </div>
        <input
          aria-label="Customer receipt file"
          type="file"
          accept=".html"
          ref={input}
          hidden
          onChange={(e) => {
            importFile(e.target.files[0]);
            e.target.value = "";
          }}
        />
        {problem && <p role="alert">{problem}</p>}
        {copy ? (
          <div aria-live="polite">
            <h3>{comparison}</h3>
            <p>
              Customer · {copy.item} · Issue {copy.history.length} · {previous.status} ·{" "}
              {money(previous.quote)}
            </p>
            <p>
              Shop · {ticket.item} · Issue {issue} · {last.status} · {money(last.quote)}
            </p>
            {comparison === "Customer has an earlier copy" &&
              ticket.history.slice(copy.history.length).map((r, i) => (
                <p key={i}>
                  Issue {copy.history.length + i + 1} · {r.note}
                </p>
              ))}
          </div>
        ) : (
          <p>Open a previously saved receipt to see whether the shop’s terms have changed.</p>
        )}
      </section>
    </>
  );
}
