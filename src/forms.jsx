import { useRef, useState } from "react";
import { receiptHTML } from "./receipts";
export function amount(input) {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(input))
    throw Error("Use a positive rupee amount or zero, with up to two decimal places.");
  return Math.round(Number(input) * 100);
}
export function download(ticket) {
  saveFile(
    receiptHTML(ticket),
    "text/html;charset=utf-8",
    "Counterfoil-" + ticket.id.slice(0, 8) + "-issue-" + ticket.history.length + ".html",
  );
}
export function saveFile(content, type, filename) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Field({ label, name, value = "", required = true, limit = 400 }) {
  return (
    <label>
      {label}
      <input name={name} defaultValue={value} maxLength={limit} required={required} />
    </label>
  );
}
export function Share({ url, label }) {
  const [message, setMessage] = useState("");
  const field = useRef(null);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Copied. Send the link directly to the recipient.");
    } catch {
      field.current.focus();
      field.current.select();
      setMessage("Link selected. Use your device’s copy command.");
    }
  }
  return (
    <div className="share">
      <label>
        {label}
        <input ref={field} readOnly value={url} onFocus={(e) => e.target.select()} />
      </label>
      <button className="light" onClick={copyLink}>
        Copy link
      </button>
      <small role="status">{message || "Anyone with this link can read its contents."}</small>
    </div>
  );
}
