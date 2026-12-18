import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
const result = await build({
  entryPoints: ["demo.tsx"],
  bundle: true,
  write: false,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
});
const page = `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Лимиты аккаунтов · демо</title>
<style>body{font:14px system-ui;background:#eef0f2;color:#24272b}footer{position:fixed;bottom:6px;left:10px;display:flex;align-items:center;gap:12px;font-size:12px}#open{border-radius:8px;padding:7px 12px;background:#fff;border:1px solid #d3d5da;cursor:pointer}</style>
<footer><button id="open">Лимиты аккаунтов</button><label>Цвет полосок <select id="colors"><option value="remaining">По остатку</option><option value="forecast">По прогнозу</option></select></label><label><input id="forecast" type="checkbox"> Показывать прогноз исчерпания лимита</label>Демо · вымышленные данные</footer>
<div id="root"></div><script>${result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script")}</script></html>`;
await mkdir(".test-build",{recursive:true});
await writeFile(".test-build/preview.html", page);
