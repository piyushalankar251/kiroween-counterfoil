# Counterfoil

Counterfoil brings the carbon-copy claim ticket back to the repair counter. At drop-off the shop and the customer can each keep a readable copy. At pickup they can compare the original estimate with the repair history and see exactly which price the customer approved.

**[Open the repair desk](https://piyushalankar251.github.io/kiroween-counterfoil/)**

## Try a complete repair

1. Select **Fill with example repair** and **Issue receipt**. The radio arrives with its leather case and a ₹450 estimate.
2. Open the customer handoff link in another browser, or send it directly to a phone. Save the offline HTML receipt.
3. In the shop, choose **Update repair**, set the stage to Ready, raise the estimate to ₹600 and record why.
4. Open the new customer link. Approve the quote or ask a question, then send the response link back. Open it in the shop browser and choose **Record response**.
5. After approval, record collection. In **Compare a copy**, open the original HTML receipt to see the earlier price and subsequent changes.

Each link carries a snapshot in its URL fragment. Send links directly to the intended person. Anyone who receives one can read it and respond to its issue. Responses establish possession of the link, not identity. The app never sends the receipt to an application server. Messaging services may retain links you send. Long histories can outgrow a messaging service’s link length. HTML receipts can be transferred as files.

## Storage and delivery

The register lives in IndexedDB in the shop browser. Each write checks the previous revision inside one transaction. A response for an older revision is rejected. Customer HTML exports are independent and open offline. Clearing the shop browser’s site data removes its register. Customers return approvals manually using response links. Use a stable HTTPS origin for the shop register.

The register backup under **Register backup and recovery** exports all tickets. Restore it in a fresh browser to continue from your latest issue. Restore merges compatible histories in one transaction and rejects a conflicting backup.

## Build

Use Bun with the committed lockfile. Run `bun install --frozen-lockfile`, `bun test`, then `bun run build`. Serve the generated `docs/` folder over HTTPS or localhost. The build bundles React and all application assets locally. No application server, API keys, analytics or CDN are required. Run `node scripts/browser-check.mjs` with Node 22 or newer and Edge installed for the two-browser acceptance test.

## Kiroween

The [product design](.kiro/specs/repair-receipts/design.md) covers each screen, the live browser storage model and the proposed Rust delivery service. The [Kiro implementation brief](.kiro/specs/repair-receipts/tasks.md) specifies the next feature and its acceptance tests. Run `bun run lint` to check source, tests and build tooling for unused imports and bindings.

Proposed category: Resurrection. The original mechanism is carbon paper: one entry produces two independently retained records. Counterfoil adds version comparison and a return path for the customer’s decision. The project spec is tracked in `.kiro/specs/repair-receipts/`. This build was implemented in Codex. A genuine Kiro development session and its evidence are still needed before submitting.
