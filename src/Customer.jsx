import { useState } from "react";
import { money, handoff, reply } from "./receipts";
import { download, Field, Share } from "./forms";
export function Customer({ ticket }) {
  const [answer, setAnswer] = useState(null),
    [error, setError] = useState("");
  const last = ticket.history.at(-1);
  const [decision, setDecision] = useState("approved");
  return (
    <>
      <header>
        <strong>Counterfoil</strong>
        <span>Customer copy</span>
      </header>
      <main>
        <section className="paper carbon">
          <div className="caption">
            CLAIM CF / {ticket.id.slice(0, 8)} · ISSUE {ticket.history.length}
          </div>
          <h1>{ticket.item}</h1>
          <p>{ticket.condition}</p>
          <p>Accessories · {ticket.accessories || "None recorded"}</p>
          <div className="quote">
            <span>{last.status} · Estimate</span>
            <strong>{money(last.quote)}</strong>
          </div>
          <ol>
            {ticket.history.map((r) => (
              <li key={r.key}>
                {r.decision ? "Customer · " : ""}
                {r.note} · {money(r.quote)}
              </li>
            ))}
          </ol>
          <button onClick={() => download(ticket)}>Save offline copy</button>
        </section>
        {last.status !== "Collected" && (
          <section className="panel">
            <h2>Respond to the shop</h2>
            {answer ? (
              <>
                <Share label="Send this response link to the shop" url={handoff("reply", answer)} />
                <button className="link" onClick={() => setAnswer(null)}>
                  Edit response
                </button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = Object.fromEntries(new FormData(e.currentTarget));
                  try {
                    setAnswer(
                      reply(
                        ticket,
                        decision,
                        decision === "approved" && !f.note
                          ? `I approve the ${money(last.quote)} estimate.`
                          : f.note,
                      ),
                    );
                    setError("");
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                <label>
                  Your decision
                  <select
                    name="decision"
                    value={decision}
                    onChange={(e) => setDecision(e.target.value)}
                  >
                    <option value="approved">Approve this estimate</option>
                    <option value="question">Ask a question</option>
                  </select>
                </label>
                <Field label="Message to the shop" name="note" required={decision === "question"} />
                <button>Create response link</button>
              </form>
            )}
            {error && <p role="alert">{error}</p>}
          </section>
        )}
      </main>
    </>
  );
}
