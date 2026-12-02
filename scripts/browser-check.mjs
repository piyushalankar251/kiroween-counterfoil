import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
const index = await readFile("docs/index.html");
const site = createServer((_request, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(index);
});
await new Promise((resolve) => site.listen(0, "127.0.0.1", resolve));
let browser;
try {
  console.log("Launching test browser");
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "msedge",
    headless: true,
    timeout: 15000,
  });
  const shop = await browser.newPage(),
    customer = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const url = process.env.COUNTERFOIL_TEST_URL || "http://127.0.0.1:" + site.address().port;
  await shop.goto(url);
  await shop.getByText("Fill with example repair").click();
  await shop.getByText("Issue receipt", { exact: true }).click();
  const link = () => shop.getByLabel("Customer handoff link").inputValue();
  const old = await link();
  await customer.goto(old);
  await customer.getByRole("heading", { name: "Transistor radio" }).waitFor();
  const download = customer.waitForEvent("download");
  await customer.getByText("Save offline copy").click();
  const file = await (await download).path();
  assert.ok((await readFile(file, "utf8")).includes("₹450"));
  async function update(stage, price, note) {
    await shop.getByText("Update repair").click();
    await shop.getByLabel("Repair stage").selectOption(stage);
    await shop.getByLabel("Estimate (₹)", { exact: true }).fill(price);
    await shop.getByLabel("What changed and why?").fill(note);
    await shop.getByText("Save new issue").click();
  }
  async function respond() {
    await customer.getByText("Create response link").click();
    return customer.getByLabel("Send this response link to the shop").inputValue();
  }
  const stale = await respond();
  await update("Ready", "600", "Replacement speaker installed");
  await shop.getByText("Replacement speaker installed", { exact: true }).waitFor();
  await shop.getByLabel("Customer receipt file").setInputFiles(file);
  await shop.getByRole("heading", { name: "Customer has an earlier copy" }).waitFor();
  await shop.goto(stale);
  await shop.getByText(/belongs to another issue/).waitFor();
  await shop.getByText("Return to register").click();
  await customer.goto(await link());
  const response = await respond();
  await shop.goto(response);
  await shop.getByText("Record response").click();
  await shop.getByText("Customer approved · ₹600").waitFor();
  await update("Collected", "600", "Radio returned with its case");
  await shop.getByText("Radio returned with its case").waitFor();
  await shop.reload();
  await shop.getByText("Collected · Estimate approved").waitFor();
  assert.equal(await shop.getByText("Update repair").count(), 0);
  await shop.getByText("Register backup and recovery").click();
  const backing = shop.waitForEvent("download");
  await shop.getByText("Back up register", { exact: true }).click();
  const backupPath = await (await backing).path();
  const restored = await browser.newPage();
  await restored.goto(url);
  await restored.getByText("Register backup and recovery").click();
  await restored.getByLabel("Register backup file").setInputFiles(backupPath);
  await restored.getByText("Collected · Estimate approved").waitFor();
  await customer.goto(old);
  await customer.getByText("₹450", { exact: true }).waitFor();
  assert.ok(await customer.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log(
    "PASS: independent customer browser, offline receipt, stale response, comparison, approval, pickup, persistence, register recovery and mobile width.",
  );
} finally {
  await browser?.close();
  site.close();
}
