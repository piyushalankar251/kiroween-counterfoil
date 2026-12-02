# Repair desk and customer counterfoil

## Product decision

The customer should be able to answer “Which price did I approve?” even after the shop updates its register. A saved customer copy therefore names one issue permanently. The current release runs on GitHub Pages with IndexedDB in the shop browser. The Rust service below is a proposed delivery option for automatically returning customer decisions.

## Screens and actions

| Screen | Information and primary action | Failure or recovery |
| --- | --- | --- |
| Register | Select a repair by item, ticket ID and stage. Open a new intake. | An empty register opens intake. A storage failure explains how to restore browser access. |
| Intake | Record item, condition, accessories, estimate and requested work. Issue the first receipt. | An invalid estimate leaves the form editable. Money is stored as integer paise. |
| Shop ticket | Show the shop original beside the yellow customer counterfoil. The current estimate, approval and repair stage are visible together. Share a snapshot or download the receipt. | A conflicting tab update asks the operator to reload. On a narrow screen the slips stack in reading order. |
| Customer copy | Lead with item and estimate, then show accessories and revision history. Save an offline copy, approve the price or ask a question. | Questions require text. A collected ticket remains readable. The link holder can respond without creating an account. |
| Response review | Show the customer’s decision alongside the exact estimate and let the shop record it. | A stale reply points the operator to the current issue. An unrelated browser directs them back to the shop register. |
| Compare and collect | Compare a saved receipt with the shop original. Show both estimates and why the price changed. Record pickup after approval. | Reject collection at an unapproved price. Preserve historical receipts after collection. |
| Recovery | Export the register or import it in another browser. | Validate the complete backup. Abort the entire merge on divergent histories and preserve any newer local record. |

Use the same item name, claim number, issue number and currency throughout. Stage and approval have visible text labels. Each paper copy remains readable without animation, color cues or a GPU.

## Current data path

The shop form calls the receipt functions to construct a new immutable issue. The storage module compares the expected history length and writes inside a single IndexedDB transaction. The UI updates after commit. The customer route reads its snapshot from the URL fragment. A response references the ticket ID and the issue key. The shop checks both and appends the decision when the operator accepts it. The acceptance test exercises two isolated browser sessions.

Shop backups, shared links and customer HTML files all contain readable ticket data. A link establishes possession, not the customer's identity. Send it directly. Saved copies keep working if the shop goes offline.

## Proposed Rust backend for direct responses

**Vertical slice.** After the shop explicitly enables hosted delivery for a ticket, a customer can press **Send decision** on their phone. The shop sees an incoming response on its next refresh. Retain file and link handoffs for offline desks. Request hosting consent before copying any existing local record to the service.

**Deployment.** A single Rust process serves the React build and a small JSON API over one HTTPS origin. SQLite on a persistent volume holds hosted tickets and a single-writer transaction orders updates. Use off-host database backups and verify restore before storing real records. GitHub Pages serves the current local edition.

| API operation | Authority | Result |
| --- | --- | --- |
| Create a hosted ticket | Signed-in shop session | Ticket and first issue, owned by the authenticated shop |
| Read or append to a ticket | Owning shop session | Current register or next issue. Append requires the expected issue ID. |
| Issue or revoke a customer link | Owning shop session | An opaque, high-entropy grant scoped to one snapshot and its response |
| Open a shared snapshot | Customer grant | Only the named issue and its preceding receipt history |
| Send a decision | Customer grant and client-generated request ID | Pending approval or question bound to that issue |
| Review a pending decision | Owning shop session and expected issue ID | Append the accepted decision and mark it recorded in one transaction |

**Storage contract.** Keep tickets keyed by shop and ticket ID. Store issues with a unique ticket and sequence pair, integer paise, stage, reason and timestamp. Keep hashed grants with scope, expiry and revocation time. Store responses with a unique grant and request ID. Commit the issue insert and current-issue pointer together. Repeating an identical delivery returns its first result. A reused request ID with changed content, or a stale revision, returns a conflict. The previous approval cannot authorize collection after a price change.

**Service boundaries.** Use a managed sign-in provider for shop identities and same-origin secure session cookies with CSRF protection on shop writes. Check ticket ownership on every shop operation. Carry the customer grant in a URL fragment, then send it in the authorization header. Keep grants and receipt bodies out of logs and caches. A revoked grant cannot submit or fetch another server copy. Revocation cannot erase a copy already downloaded.

**UI changes for hosted delivery.** A submitted customer decision shows a confirmation only after the server commits. On timeout, offer retry with the same request ID. On revision conflict, show the old issue and ask for a fresh link. The shop reviews pending decisions in the ticket history. A collection remains pending until the server confirms it. Keep hosted and browser-only ownership explicit so both devices cannot silently become the source of truth.

**Verification.** Test two shops with distinct ownership, duplicate delivery, revocation, stale approval, transaction rollback and restart. Then use separate shop and customer browsers to revise ₹450 to ₹600, reject the old reply, record the new approval, collect the radio and reopen the ₹450 offline copy. Use Rust formatting, compiler warnings and Clippy on the service when implemented. [Rust lint reference](https://doc.rust-lang.org/rustc/lints/listing/warn-by-default.html)
