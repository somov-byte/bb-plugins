import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { build } from "esbuild";
import { unlink, mkdir } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
test("bb validates the footer action, loads overlay, invokes RPC on open and closes", async (t) => {
  const dom = new JSDOM("<html><body></body></html>", {
    url: "https://usage.invalid",
    pretendToBeVisual: true,
  });
  for (const prop of [
    "document",
    "window",
    "HTMLElement",
    "Node",
    "HTMLSelectElement",
    "localStorage",
    "MutationObserver",
    "Element",
    "getComputedStyle",
  ])
    globalThis[prop] = dom.window[prop];
  t.after(() => dom.window.close());
  const { loadPluginApp, renderSlot } = await import("@get-bb/plugin-sdk/testing/app");
  const outfile = "./.test-build/check-app.mjs";
  await mkdir("./.test-build", { recursive: true });
  await build({
    entryPoints: ["app.tsx"],
    outfile,
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
  });
  t.after(() => unlink(outfile));
  const app = await loadPluginApp(() => import(outfile));
  const action = app.experimentalSidebarFooterItems[0];
  assert.equal(action.kind, "action");
  let calls = 0;
  const slot = renderSlot(
    app.appOverlays[0],
    {},
    {
      rpc: {
        card: () => {
          calls++;
          return { snapshot: { polledAt: null, hosts: [] }, names: {}, selected: [] };
        },
      },
    },
  );
  t.after(() => slot.lifecycle.unmount());
  assert.equal(calls, 0);
  await action.onActivate({});
  await wait(150);
  assert.equal(calls, 1);
  assert.ok(document.querySelector(".quotaBoard"));
  await action.onActivate({});
  await wait(50);
  assert.equal(document.querySelector(".quotaBoard"), null);
});
