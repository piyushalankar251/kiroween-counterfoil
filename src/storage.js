import { compare, validate } from "./receipts";
let opened;
export async function restore(backup) {
  if (
    backup?.format !== "counterfoil-register-v1" ||
    !Array.isArray(backup.tickets) ||
    backup.tickets.length > 10000
  )
    throw Error("Choose a Counterfoil register backup.");
  const items = backup.tickets.map(validate);
  if (new Set(items.map((t) => t.id)).size !== items.length)
    throw Error("Duplicate ticket in backup.");
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("tickets", "readwrite"),
      store = tx.objectStore("tickets");
    let problem = "";
    for (const item of items) {
      const req = store.get(item.id);
      req.onsuccess = () => {
        if (!req.result) {
          store.add(item);
          return;
        }
        const match = compare(req.result, item);
        if (match === "Customer has a later copy") store.put(item);
        if (match === "Conflicting copies") {
          problem = "A ticket conflicts with this register. No tickets were imported.";
          tx.abort();
        }
      };
    }
    tx.oncomplete = resolve;
    tx.onabort = () => reject(Error(problem || "Restore failed. The register was unchanged."));
  });
}
function open() {
  if (!opened)
    opened = new Promise((resolve, reject) => {
      const req = indexedDB.open("counterfoil-desk", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("tickets", { keyPath: "id" });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  return opened;
}
export async function tickets() {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = db.transaction("tickets").objectStore("tickets").getAll();
    req.onsuccess = () =>
      resolve(req.result.sort((a, b) => b.history.at(-1).at.localeCompare(a.history.at(-1).at)));
    req.onerror = () => reject(req.error);
  });
}
export async function save(ticket, previousLength) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("tickets", "readwrite");
    const store = tx.objectStore("tickets");
    const req = store.get(ticket.id);
    req.onsuccess = () => {
      if ((req.result?.history.length ?? 0) !== previousLength) {
        tx.abort();
        return;
      }
      store.put(ticket);
    };
    tx.oncomplete = resolve;
    tx.onabort = () =>
      reject(tx.error || Error("Another tab changed this ticket. Reload before saving."));
    tx.onerror = () => reject(tx.error);
  });
}
