import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Customer } from "./Customer";
import { Desk, NewTicket } from "./Repair";
import { saveFile } from "./forms";
import { money, recordReply, checkReply, unpack } from "./receipts";
import { restore, save, tickets } from "./storage";
function App() {
  const [route, setRoute] = useState(() => parseRoute());
  useEffect(() => {
    const changed = () => setRoute(parseRoute());
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  if (route?.kind === "receipt")
    return <Customer key={route.data.history.at(-1).key} ticket={route.data} />;
  if (route?.kind === "invalid")
    return (
      <main>
        <h1>Invalid handoff link</h1>
        <a href="#">Open repair desk</a>
      </main>
    );
  return <Register route={route} />;
}
function Register({ route }) {
  const [list, setList] = useState(null),
    [selected, setSelected] = useState(""),
    [adding, setAdding] = useState(false),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  useEffect(() => {
    tickets()
      .then((rows) => {
        setList(rows);
        setSelected(rows[0]?.id || "");
      })
      .catch(() =>
        setError(
          "Local storage could not open. Allow this site to store repair receipts and reload.",
        ),
      );
  }, []);
  const loaded = list !== null;
  const ticket = list?.find((t) => t.id === selected);
  const backupInput = useRef(null);
  const [backupStatus, setBackupStatus] = useState("");
  async function loadBackup(file) {
    if (!file) return;
    try {
      if (file.size > 10000000) throw Error("The backup exceeds 10 MB.");
      await restore(JSON.parse(await file.text()));
      const rows = await tickets();
      setList(rows);
      setSelected(rows[0]?.id || "");
      setAdding(false);
      setBackupStatus("Register restored.");
      setError("");
    } catch (e) {
      setError(e.message);
      setBackupStatus("");
    }
  }
  async function commit(make, prev) {
    if (pending) return false;
    setPending(true);
    setError("");
    try {
      const t = make();
      await save(t, prev);
      setList(await tickets());
      setSelected(t.id);
      setAdding(false);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setPending(false);
    }
  }
  if (route?.kind === "reply") {
    const r = route.data,
      target = list?.find((t) => t.id === r?.id);
    let problem = "";
    if (target) {
      try {
        checkReply(target, r);
      } catch (e) {
        problem = e.message;
      }
    }
    return (
      <main>
        <section className="paper">
          <div className="caption">INCOMING CUSTOMER RESPONSE</div>
          <h1>{target?.item || "Repair desk"}</h1>
          {target && !problem ? (
            <>
              <p>
                {r.decision === "approved" ? "Customer approves" : "Customer asks about"} the{" "}
                {money(target.history.at(-1).quote)} estimate.
              </p>
              <blockquote>{r.note}</blockquote>
              <button
                disabled={pending}
                onClick={async () => {
                  if (await commit(() => recordReply(target, r), target.history.length))
                    location.hash = "";
                }}
              >
                Record response
              </button>
            </>
          ) : (
            <p>
              {problem ||
                (loaded
                  ? "Open this response in the browser that holds the original shop ticket."
                  : "Opening shop records…")}
            </p>
          )}
          {error && <p role="alert">{error}</p>} <a href="#">Return to register</a>
        </section>
      </main>
    );
  }
  return (
    <>
      <header>
        <strong>Counterfoil</strong>
        <span>Repair desk</span>
      </header>
      <main>
        <div className="heading">
          <div>
            <div className="caption">REPAIR REGISTER</div>
            <h1>The claim book</h1>
          </div>
          {list?.length > 0 && <button onClick={() => setAdding(true)}>New repair</button>}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {loaded && (
          <>
            {list?.length > 0 && (
              <label className="selectTicket">
                Open ticket
                <select
                  value={adding ? "" : selected}
                  onChange={(e) => {
                    setSelected(e.target.value);
                    setAdding(false);
                    setError("");
                  }}
                >
                  {adding && <option value="">New repair</option>}
                  {list.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.item} · {t.id.slice(0, 8)} · {t.history.at(-1).status}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {adding || !ticket ? (
              <NewTicket
                commit={commit}
                pending={pending}
                cancel={ticket ? () => setAdding(false) : null}
              />
            ) : (
              <Desk key={ticket.id} ticket={ticket} commit={commit} pending={pending} />
            )}
          </>
        )}
        {loaded && (
          <details className="panel">
            <summary>Register backup and recovery</summary>
            <p>
              Save a private backup to move your shop register to another browser. Restoring
              preserves newer local issues and rejects conflicting histories.
            </p>
            <div className="actions">
              <button
                className="light"
                onClick={async () => {
                  try {
                    saveFile(
                      JSON.stringify({
                        format: "counterfoil-register-v1",
                        tickets: await tickets(),
                      }),
                      "application/json",
                      "counterfoil-register.json",
                    );
                  } catch (e) {
                    setError(e.message);
                  }
                }}
              >
                Back up register
              </button>
              <button className="light" onClick={() => backupInput.current.click()}>
                Restore backup
              </button>
            </div>
            <input
              hidden
              ref={backupInput}
              type="file"
              accept=".json"
              aria-label="Register backup file"
              onChange={(e) => {
                loadBackup(e.target.files[0]);
                e.target.value = "";
              }}
            />
            <p role="status">{backupStatus}</p>
          </details>
        )}
        <footer>
          Shop records are stored in this browser. Back up the register before clearing site data.
        </footer>
      </main>
    </>
  );
}
function parseRoute() {
  if (!location.hash || location.hash === "#") return null;
  try {
    return unpack(location.hash);
  } catch {
    return { kind: "invalid" };
  }
}
createRoot(document.getElementById("root")).render(<App />);
