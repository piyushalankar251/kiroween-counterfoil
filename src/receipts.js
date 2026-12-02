export const statuses = ["Received", "Ready", "Collected"];
const fields = ["at", "quote", "status", "note", "key", "decision"];
const textOK = (value, limit = 400) => typeof value === "string" && value.length <= limit;
const quoteOK = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 999999999;
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});
export const money = (paise) => rupees.format(paise / 100);

function issue(status, quote, note) {
  return { key: crypto.randomUUID(), at: new Date().toISOString(), status, quote, note };
}

export function validate(ticket) {
  if (
    ticket?.format !== "counterfoil-v1" ||
    !/^[0-9a-f-]{36}$/i.test(ticket.id) ||
    !textOK(ticket.item, 90) ||
    !ticket.item.trim() ||
    !textOK(ticket.condition) ||
    !textOK(ticket.accessories) ||
    !Array.isArray(ticket.history) ||
    !ticket.history.length ||
    ticket.history.length > 256
  )
    throw Error("This file has an invalid repair receipt.");
  let previous = -1;
  for (const entry of ticket.history) {
    const stage = statuses.indexOf(entry?.status);
    if (
      stage < 0 ||
      stage < previous ||
      stage > previous + 1 ||
      previous === 2 ||
      !quoteOK(entry.quote) ||
      !textOK(entry.note) ||
      !entry.note.trim() ||
      !/^[a-f0-9-]{36}$/i.test(entry.key) ||
      (entry.decision !== undefined && !["approved", "question"].includes(entry.decision)) ||
      !textOK(entry.at, 32) ||
      !Number.isFinite(Date.parse(entry.at))
    )
      throw Error("Invalid receipt history.");
    previous = stage;
  }
  return ticket;
}
export function create(item, condition, accessories, quote, note) {
  return validate({
    format: "counterfoil-v1",
    id: crypto.randomUUID(),
    item: item.trim(),
    condition,
    accessories,
    history: [issue("Received", quote, note)],
  });
}
export function revise(ticket, status, quote, note) {
  if (status === "Collected" && (!approved(ticket) || quote !== ticket.history.at(-1).quote))
    throw Error("Record customer approval of the current estimate before pickup.");
  return validate({ ...ticket, history: [...ticket.history, issue(status, quote, note)] });
}
export function approved(ticket) {
  const price = ticket.history.at(-1).quote;
  for (const issue of [...ticket.history].reverse()) {
    if (issue.quote !== price) return false;
    if (issue.decision) return issue.decision === "approved";
  }
  return false;
}
export function reply(ticket, decision, note) {
  const last = ticket.history.at(-1);
  if (
    last.status === "Collected" ||
    !["approved", "question"].includes(decision) ||
    !textOK(note) ||
    !note.trim()
  )
    throw Error("Enter a response to an open ticket.");
  return { id: ticket.id, key: last.key, decision, note: note.trim() };
}
export function checkReply(ticket, response) {
  const last = ticket.history.at(-1);
  if (ticket.id !== response?.id || last.key !== response.key)
    throw Error("This response belongs to another issue. Share the current customer link.");
  return reply(ticket, response.decision, response.note);
}
export function recordReply(ticket, response) {
  const { decision, note } = checkReply(ticket, response);
  const { status, quote } = ticket.history.at(-1);
  return validate({
    ...ticket,
    history: [...ticket.history, { ...issue(status, quote, note), decision }],
  });
}
export function handoff(kind, data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const payload = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  return location.href.split("#")[0] + "#" + kind + "=" + payload;
}
export function unpack(fragment) {
  const [kind, payload] = fragment.replace(/^#/, "").split("=");
  if (!["receipt", "reply"].includes(kind) || !payload || payload.length > 1000000)
    throw Error("Invalid handoff link.");
  const bytes = Uint8Array.from(atob(payload.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
  const data = JSON.parse(new TextDecoder().decode(bytes));
  return { kind, data: kind === "receipt" ? validate(data) : data };
}
export function compare(shop, copy) {
  validate(shop);
  validate(copy);
  if (shop.id !== copy.id) return "Different ticket";
  if (["item", "condition", "accessories"].some((k) => shop[k] !== copy[k]))
    return "Conflicting copies";
  const count = Math.min(shop.history.length, copy.history.length);
  for (let i = 0; i < count; i++) {
    if (fields.some((k) => shop.history[i][k] !== copy.history[i][k])) return "Conflicting copies";
  }
  if (shop.history.length === copy.history.length) return "Copies match";
  return copy.history.length < shop.history.length
    ? "Customer has an earlier copy"
    : "Customer has a later copy";
}
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
export function receiptHTML(ticket) {
  validate(ticket);
  const rows = ticket.history
    .map(
      (entry, index) => `
    <li><h3>Issue ${index + 1} · ${entry.status} · ${money(entry.quote)}</h3>
    <p>${escape(entry.note)}</p><small>${escape(entry.at)}</small></li>`,
    )
    .join("");
  const data = JSON.stringify(ticket).replaceAll("<", "\\u003c");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Counterfoil · Customer copy</title>
<style>
  body{max-width:40rem;margin:3rem auto;padding:1rem;background:#f9edc6;color:#242925;font:18px/1.5 system-ui}
  h1{font:bold 2.6rem Georgia} li{border-top:1px dashed;padding:1rem 0} small{overflow-wrap:anywhere}
</style></head><body><main>
<p>COUNTERFOIL / CUSTOMER COPY</p><h1>${escape(ticket.item)}</h1>
<small>Ticket ${escape(ticket.id)}</small><p>Condition: ${escape(ticket.condition)}</p>
<p>Left with item: ${escape(ticket.accessories)}</p><ol>${rows}</ol></main>
<script type="application/json" id="counterfoil-data">${data}</script></body></html>`;
}
export function readCopy(html) {
  if (html.length > 1000000) throw Error("Choose a Counterfoil receipt smaller than 1 MB.");
  const match = html.match(
    /<script type="application\/json" id="counterfoil-data">([\s\S]*?)<\/script>/,
  );
  if (!match) throw Error("Choose a customer HTML copy exported by Counterfoil.");
  return validate(JSON.parse(match[1]));
}
