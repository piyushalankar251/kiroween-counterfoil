import { mkdir, writeFile } from "node:fs/promises";
const build = await Bun.build({
  entrypoints: ["src/app.jsx"],
  minify: true,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
});
if (!build.success) throw new Error(build.logs.join("\n"));
const js = await build.outputs[0].text();
const css = await Bun.file("src/style.css").text();
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1e3b34"><title>Counterfoil · Repair desk</title><style>' +
  css +
  '</style></head><body><div id="root"></div><script type="module">' +
  js.replace(/<\/script/gi, "<\\/script") +
  "</script></body></html>";
await mkdir("docs", { recursive: true });
await writeFile("docs/index.html", html);
