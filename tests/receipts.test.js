import { expect, test } from "bun:test";
import {
  create,
  compare,
  revise,
  receiptHTML,
  readCopy,
  reply,
  recordReply,
  approved,
} from "../src/receipts";
const intake = () => create("Radio", "Scratched", "Case", 45000, "Inspect dial");
test("a saved receipt is independent, readable and safely round-trippable", () => {
  const ticket = create("<radio>", "case", "</script>", 0, "₹0 inspection");
  const html = receiptHTML(ticket);
  expect(html).toContain("&lt;radio&gt;");
  expect(readCopy(html)).toEqual(ticket);
});
test("distinguishes matching, earlier, later, divergent and unrelated copies", () => {
  const a = intake(),
    b = revise(a, "Ready", 60000, "New speaker");
  expect(compare(a, a)).toBe("Copies match");
  expect(compare(b, a)).toContain("earlier");
  expect(compare(a, b)).toContain("later");
  expect(compare(b, revise(a, "Ready", 45000, "Cleaned contacts"))).toContain("Conflicting");
  expect(compare(a, intake())).toBe("Different ticket");
});
test("bound replies, questions, revised prices and collection", () => {
  const a = intake(),
    yes = reply(a, "approved", "Proceed"),
    b = recordReply(a, yes);
  expect(approved(b)).toBe(true);
  expect(() => recordReply(b, yes)).toThrow();
  const c = revise(b, "Ready", 60000, "Replacement part");
  expect(approved(c)).toBe(false);
  expect(() => revise(c, "Collected", 60000, "Picked up")).toThrow();
  const d = recordReply(c, reply(c, "question", "Is the old part included?"));
  expect(approved(d)).toBe(false);
  const e = recordReply(d, reply(d, "approved", "Agreed"));
  const f = revise(e, "Collected", 60000, "Collected with case");
  expect(() => revise(f, "Ready", 0, "Reopen")).toThrow();
});
test("malformed and oversized imports fail", () => {
  expect(() => readCopy("<html></html>")).toThrow();
  expect(() => readCopy("a".repeat(1000001))).toThrow();
});
