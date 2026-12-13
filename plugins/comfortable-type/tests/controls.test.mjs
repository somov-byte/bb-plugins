import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { readdirSync } from "node:fs";
import { JSDOM } from "jsdom";

const require = createRequire(import.meta.url);
const plugins = join(homedir(), ".bb", "plugins");
const toolchain = readdirSync(plugins).filter(name => name.startsWith("toolchain-")).sort().at(-1);
const buildTools = createRequire(join(plugins, toolchain, "package.json"));
await buildTools("esbuild").build({
  entryPoints: ["app.tsx", "preferences.ts", "store.ts", "theme.ts"],
  outdir: ".test-build", bundle: true, format: "esm", platform: "node", jsx: "automatic",
  external: ["react", "react/jsx-runtime", "@get-bb/plugin-sdk/app"],
  loader: { ".css": "empty" },
});

const { defaults, controls, presets, decode, encode, normalize, STORAGE_KEY } = await import("../.test-build/preferences.js");
const { createPreferenceStore } = await import("../.test-build/store.js");
const { renderTheme } = await import("../.test-build/theme.js");

test("invalid saved values are bounded before CSS interpolation", () => {
  assert.deepEqual(decode("{broken"), defaults);
  assert.deepEqual(decode('{"version":99,"settings":{"chatSize":24}}'), defaults);
  const migrated = decode('{"version":1,"settings":{"chatSize":22,"sidebarSize":12}}');
  assert.equal(migrated.chatSize, 22);
  assert.equal(migrated.sidebarSize, 12);
  assert.equal(migrated.chatWidth, 1120);
  const normalized = normalize({ chatSize: 999, sidebarSize: -100, codeSize: "18px; color:red", lineHeight: 1.623, rowHeight: NaN });
  assert.equal(normalized.chatSize, 28);
  assert.equal(normalized.sidebarSize, 10);
  assert.equal(normalized.codeSize, 15);
  assert.equal(normalized.lineHeight, 1.6);
  assert.equal(normalized.rowHeight, 26);
  assert.ok(!renderTheme(normalized).includes("color:red"));
  for (const control of controls) {
    for (const bound of [control.min, control.max]) {
      const css = renderTheme({ ...defaults, [control.key]: bound });
      const parsed = buildTools("lightningcss").transform({ filename: "theme.css", code: Buffer.from(css), minify: true });
      assert.ok(parsed.code.length > 0);
    }
  }
  assert.equal(renderTheme({ ...defaults, enabled: false }), "");
});

test("persistence, external updates, failed storage, and subscription cleanup", () => {
  let saved = null, notify, listenCount = 0, stopCount = 0;
  const adapter = { read: () => saved, write: value => { saved = value; }, listen(fn) { notify = fn; listenCount++; return () => { stopCount++; }; } };
  const store = createPreferenceStore(adapter);
  const off1 = store.subscribe(() => {}), off2 = store.subscribe(() => {});
  assert.equal(listenCount, 1);
  store.update({ chatSize: 24 });
  assert.equal(createPreferenceStore(adapter).getSnapshot().settings.chatSize, 24);
  notify(encode({ ...defaults, sidebarSize: 11 }));
  assert.equal(store.getSnapshot().settings.sidebarSize, 11);
  notify(null);
  assert.deepEqual(store.getSnapshot().settings, defaults);
  off1(); assert.equal(stopCount, 0);
  off2(); assert.equal(stopCount, 1);
  const blocked = createPreferenceStore({ read() { throw Error("blocked"); }, write() { throw Error("quota"); }, listen: () => () => {} });
  blocked.update({ chatSize: 26 });
  assert.equal(blocked.getSnapshot().settings.chatSize, 26);
  assert.match(blocked.getSnapshot().error, /сохранить/);
});

test("real SDK frontend: slider endpoints, presets, storage, toggle, reset and dispose", async () => {
  const dom = new JSDOM('<!doctype html><html><head></head><body><main data-thread-window><div data-page-scroll-viewport><div data-test-scroll-content><div class="max-w-[760px]" data-test-transcript></div><div class="max-w-[760px]" data-test-composer></div></div></div><div data-scroll-overlay><div data-thread-context-card hidden></div></div></main><div class="max-w-[760px]" data-test-unrelated></div></body></html>', { url: "http://localhost:38886/", pretendToBeVisual: true });
  for (const name of ["window", "document", "navigator", "HTMLElement", "Element", "HTMLInputElement", "HTMLSelectElement", "HTMLTextAreaElement", "Node", "MutationObserver", "Event", "CustomEvent", "StorageEvent", "localStorage", "getComputedStyle"])
    Object.defineProperty(globalThis, name, { configurable: true, value: name === "getComputedStyle" ? dom.window.getComputedStyle.bind(dom.window) : dom.window[name] });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { act, fireEvent } = await import("@testing-library/react");
  const { installTestPluginRuntime, loadPluginApp, mountPluginContentScripts, renderSlot } = await import("@get-bb/plugin-sdk/testing/app");
  installTestPluginRuntime();
  globalThis.__bbPluginRuntime.jsxRuntime = await import("react/jsx-runtime");
  const app = await loadPluginApp(() => import("../dist/app.js"));
  const footer = app.experimentalSidebarFooterItems[0];
  assert.equal(footer.kind, "disclosure");
  assert.equal(footer.label, "Размер текста");
  const mounted = await mountPluginContentScripts(app, { pluginId: "comfortable-type", generation: 1 });
  const slot = renderSlot(footer, { dismiss() {} });
  try {
    // The compact panel exposes only the three everyday controls.
    assert.equal(slot.container.querySelectorAll(".ct-controls > .ct-sliders input[type=range]").length, 3);
    assert.equal(slot.container.querySelector("details").open, false);
    assert.ok(slot.getByRole("slider", { name: "Ширина чата" }));
    fireEvent.click(slot.getByText("Код и интервалы"));
    assert.equal(slot.container.querySelector("details").open, true);
    assert.equal(slot.getAllByRole("slider").length, 6);
    assert.equal(slot.getByRole("button", { name: "Баланс" }).getAttribute("aria-pressed"), "true");
    assert.equal(slot.getByRole("region", { name: "Быстрые пресеты" }).querySelectorAll("button").length, 3);
    const style = () => document.querySelector("style[data-comfortable-type]");
    assert.ok(style());
    const widthRule = [...style().sheet.cssRules].find(rule => rule.selectorText?.includes('[class~="max-w-[760px]"]'));
    assert.ok(widthRule);
    assert.equal(widthRule.style.getPropertyValue("max-width"), "min(100%, var(--comfortable-chat-width))");
    assert.equal(document.querySelectorAll(widthRule.selectorText).length, 2);
    assert.ok(!document.querySelector("[data-test-unrelated]").matches(widthRule.selectorText));
    const reserveRule = [...style().sheet.cssRules].find(rule => rule.selectorText?.includes(":has([data-scroll-overlay]"));
    assert.ok(reserveRule);
    assert.equal(document.querySelectorAll(reserveRule.selectorText).length, 0);
    document.querySelector("[data-thread-context-card]").hidden = false;
    assert.equal(document.querySelectorAll(reserveRule.selectorText).length, 1);
    assert.ok(document.querySelector("[data-test-scroll-content]").matches(reserveRule.selectorText));
    document.querySelector("[data-thread-context-card]").hidden = true;
    for (const control of controls) {
      const input = slot.getByRole("slider", { name: control.label });
      for (const value of [control.min, control.max]) {
        fireEvent.change(input, { target: { value: String(value) } });
        assert.equal(decode(localStorage.getItem(STORAGE_KEY))[control.key], value);
        assert.ok(style().textContent.includes(`${control.css}: ${value}${control.unit} !important`));
      }
    }
    fireEvent.click(slot.getByRole("checkbox"));
    assert.equal(style().textContent, "");
    assert.ok(slot.getAllByRole("slider").every(input => input.disabled));
    fireEvent.click(slot.getByRole("checkbox"));
    assert.ok(style().textContent.length > 0);
    for (const preset of presets) {
      // Selecting a preset is also an explicit request to enable sizing.
      fireEvent.click(slot.getByRole("checkbox"));
      assert.equal(slot.getByRole("button", { name: preset.name }).getAttribute("aria-pressed"), "false");
      fireEvent.click(slot.getByRole("button", { name: preset.name }));
      assert.deepEqual(decode(localStorage.getItem(STORAGE_KEY)), preset.settings);
      assert.equal(slot.getByRole("checkbox").checked, true);
      assert.equal(slot.getAllByRole("button", { pressed: true }).length, 1);
      assert.equal(slot.getByRole("button", { name: preset.name }).getAttribute("aria-pressed"), "true");
      for (const control of controls) {
        assert.equal(Number(slot.getByRole("slider", { name: control.label }).value), preset.settings[control.key]);
        assert.ok(style().textContent.includes(`${control.css}: ${preset.settings[control.key]}${control.unit} !important`));
      }
    }
    fireEvent.change(slot.getByRole("slider", { name: "Сообщения и поле ввода" }), { target: { value: "22" } });
    assert.equal(slot.getAllByRole("button", { pressed: false }).length, 3);
    assert.ok(slot.getByText("Свои настройки"));
    fireEvent.click(slot.getByRole("button", { name: "Сбросить" }));
    assert.deepEqual(decode(localStorage.getItem(STORAGE_KEY)), defaults);
    assert.equal(slot.getByRole("button", { name: "Баланс" }).getAttribute("aria-pressed"), "true");
    const external = encode({ ...defaults, chatSize: 22 });
    localStorage.setItem(STORAGE_KEY, external);
    await act(async () => window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY, newValue: external })));
    assert.equal(slot.getByRole("slider", { name: "Сообщения и поле ввода" }).value, "22");
    assert.ok(style().textContent.includes("--comfortable-chat-size: 22px !important"));
  } finally {
    slot.lifecycle.unmount();
    await mounted.lifecycle.dispose();
  }
  assert.equal(document.querySelector("style[data-comfortable-type]"), null);
  dom.window.close();
});
