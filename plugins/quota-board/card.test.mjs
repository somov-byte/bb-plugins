import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { build } from "esbuild";
import { createHash } from "node:crypto";

test("render the real card with demo data", async (t) => {
  const page = await readFile(".test-build/preview.html", "utf8");
  const dom = new JSDOM(page, {
    url: "https://usage.invalid",
    runScripts: "dangerously",
    pretendToBeVisual: true,
  });
  const { document: d, Event, KeyboardEvent, localStorage } = dom.window;
  t.after(() => dom.window.close());
  const find = (selector) => {
    const el = d.querySelector(selector);
    assert.ok(el, selector);
    return el;
  };
  const all = (selector) => Array.from(d.querySelectorAll(selector));
  const click = async (selector) => {
    find(selector).click();
    await wait(30);
  };
  const pick = async (value) => {
    const menu = find(".quotaBoard select");
    menu.value = value;
    menu.dispatchEvent(new Event("change", { bubbles: true }));
    await wait(30);
  };
  for (let i = 0; i < 45 && !d.querySelector(".account"); i++) await wait(40);
  assert.equal(all(".account").length, 12);
  const resetTimes = () => all(".window time").map((el) => el.textContent);
  const initialTimes = resetTimes();
  assert.ok(initialTimes.length > 0);
  const tones = () =>
    all(".window").map((row) => ({
      login: row.closest(".account").querySelector("b").textContent,
      value: row.querySelector("strong").textContent,
      color: row.style.getPropertyValue("--tone"),
    }));
  const remaining = tones();
  const checkColor = (value, color) => {
    const matches = remaining.filter((row) => row.value === value);
    assert.ok(matches.length > 0, value);
    for (const row of matches) assert.equal(row.color, color, row.login + " " + value);
  };
  for (const pct of [100, 91, 51]) checkColor(pct + "%", "#22b565");
  for (const pct of [50, 40, 21]) checkColor(pct + "%", "#ec920d");
  for (const pct of [20, 0]) checkColor(pct + "%", "#ef4444");
  checkColor("—", "#909499");
  const switchColors = async (mode) => {
    find("#colors").value = mode;
    find("#colors").dispatchEvent(new Event("change", { bubbles: true }));
    await wait(30);
  };
  await switchColors("forecast");
  assert.equal(tones().find((row) => row.value === "40%").color, "#909499");
  assert.deepEqual(
    tones()
      .filter((row) => row.login === "olga@example.org")
      .map((row) => row.color),
    ["#909499", "#909499"],
  );
  assert.equal(
    tones().find((row) => row.login === "zoya@example.org" && row.value === "100%").color,
    "#22b565",
  );
  await switchColors("remaining");
  assert.deepEqual(tones(), remaining);
  assert.doesNotMatch(find(".quotaBoard").textContent, /кончится/i);
  await click("#forecast");
  assert.match(find(".quotaBoard").textContent, /кончится/i);
  assert.deepEqual(tones(), remaining);
  assert.deepEqual(resetTimes(), initialTimes);
  await click("#forecast");
  assert.doesNotMatch(find(".quotaBoard").textContent, /кончится/i);
  assert.deepEqual(
    all(".group").map(
      (x) =>
        x.firstElementChild.nextElementSibling.nextSibling.textContent.trim() +
        " " +
        x.querySelector("span").textContent,
    ),
    ["Claude Code 5", "Codex 7"],
  );
  assert.equal(all(".account b")[0].textContent, "andrey@example.org");
  assert.deepEqual(
    all(".account[data-selected] b").map((x) => x.textContent),
    ["maria@example.org", "alex@example.org"],
  );
  assert.equal(all(".chosen").length, 2);
  assert.equal(find(".chosen").textContent.trim(), "✓ Выбран пулом");
  await click(".group");
  assert.match(find(".group .selection").textContent, /maria@example/);
  assert.equal(all(".account").length, 7);
  await pick("alpha");
  assert.equal(find(".account[data-selected] b").textContent, "alex@example.org");
  assert.equal(all(".account").length, 12);
  assert.equal(all(".account b")[0].textContent, "alex@example.org");
  assert.equal(all(".account b").filter((x) => x.textContent === "anna@example.org").length, 2);
  await pick("original");
  assert.equal(find(".account b").textContent, "olga@example.org");
  await pick("groups");
  assert.equal(all(".account").length, 7);
  await click(".tabs button:last-child");
  assert.equal(all(".chosen").length, 0);
  assert.equal(all(".account").length, 2);
  assert.equal(find(".account b").textContent, "olga@example.org");
  await click(".tabs button");
  assert.equal(all(".account").length, 7);
  await click(".sizes button:last-child");
  assert.equal(find(".quotaBoard").style.fontSize, "13px");
  assert.equal(all('[title="Крупные цифры"]').length, 0);
  assert.ok(all(".bar").length > 0);
  await click('[title="Развернуть"]');
  assert.match(find(".quotaBoard").style.width, /100vw/);
  await click('[title="Прежний размер"]');
  assert.equal(find(".quotaBoard").style.width, "402px");
  const grip = find(".grip");
  find(".quotaBoard").getBoundingClientRect = () => ({ width: 402, height: 530 });
  grip.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" }));
  await wait(30);
  assert.equal(find(".quotaBoard").style.width, "426px");
  grip.hasPointerCapture = () => true;
  grip.setPointerCapture = () => {};
  for (const [type, x, y] of [
    ["pointerdown", 400, 100],
    ["pointermove", 570, 55],
  ]) {
    grip.dispatchEvent(new dom.window.MouseEvent(type, { clientX: x, clientY: y, bubbles: true }));
  }
  await wait(60);
  assert.equal(find(".quotaBoard").style.width, "572px");
  assert.equal(find(".quotaBoard").style.height, "575px");
  await click('[title^="Закрыть"]');
  assert.equal(all(".quotaBoard").length, 0);
  assert.ok(!JSON.stringify(localStorage).includes("@"));
  await click("#open");
  await wait(40);
  assert.equal(find(".quotaBoard").style.width, "572px");
  assert.equal(find(".quotaBoard").style.fontSize, "13px");
  assert.equal(all(".account").length, 7);
  await click(".sizes button:nth-child(2)");
  assert.equal(find(".quotaBoard").style.fontSize, "12px");
  await click('[title^="Закрыть"]');
});
test("pool joined by hash despite changed order, host sign-ins checked against reset time", async () => {
  const out = await build({
    entryPoints: ["server.ts"],
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
    packages: "external",
  });
  const { writeFile, unlink } = await import("node:fs/promises");
  const filename = "./.test-build/check-server.mjs";
  await writeFile(filename, out.outputFiles[0].contents);
  const { createReader, contract } = await import(filename);
  await unlink(filename);
  const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);
  const resources = ["resource-b", "resource-a"].map((id) => ({
    id,
    providerId: "codex",
    label: "same@example.org",
    accountKey: "workspace",
  }));
  const status = {
    accepting: true,
    routing: { codex: true, claude: false },
    accounts: resources.map((r, i) => ({ ...r, provider: "codex", enabled: true, active: i === 0 })),
  };
  const reset = Date.now() + 3600000;
  let machineReset = reset;
  const usage = (usedPercent, at = reset) => ({
    status: "ok",
    accountEmail: "machine@example.org",
    accountKey: "private-key",
    planLabel: "Team",
    windows: [
      { label: "Current session", kind: "five-hour", resetsAt: new Date(at).toISOString(), usedPercent },
      {
        label: "Weekly limit",
        kind: "weekly",
        resetsAt: new Date(at + 86400000).toISOString(),
        usedPercent: 12,
      },
    ],
  });
  const store = new Map();
  const storage = {
    kv: {
      get: async (key) => structuredClone(store.get(key) ?? null),
      set: async (key, val) => store.set(key, structuredClone(val)),
      delete: async (key) => store.delete(key),
      list: async (prefix) => [...store.keys()].filter((k) => k.startsWith(prefix)),
    },
  };
  const calls = [];
  let offline = false;
  let downHost = false;
  let disabled = false;
  const sdk = {
    plugins: {
      callRpc: async ({ pluginId, method, input, outputSchema }) => {
        calls.push({ pluginId, method, input });
        if (offline) throw Error("pool offline");
        if (method === "status.get") return outputSchema.parse(status);
        if (method === "provider-usage.v1.listResources") return outputSchema.parse({ resources });
        if (method === "provider-usage.v1.getResource") {
          if (disabled && input.resourceId === "resource-a") throw Error("one account offline");
          return outputSchema.parse({
            observedAt: Date.now(),
            usage: usage(input.resourceId === "resource-b" ? 60 : 0),
          });
        }
        throw Error("Unexpected RPC");
      },
    },
    hosts: {
      list: async () => [{ id: "h", name: "Laptop", status: "connected", lifecycle: { phase: "active" } }],
    },
    system: {
      config: async () => ({ primaryHostId: "h" }),
      usageLimits: async () => {
        if (downHost) throw Error("Host unavailable");
        return { codex: usage(20, machineReset) };
      },
    },
  };
  const { readCard } = createReader({ sdk, storage });
  const first = contract.card.output.parse(await readCard(false));
  const pool = first.snapshot.pool.accounts;
  assert.equal(first.snapshot.hosts[0].providers[0].windows[0].usedPercent, 20);
  assert.deepEqual(
    pool.map((a) => a.windows[0].usedPercent),
    [60, 0],
  );
  assert.deepEqual(
    pool.map((a) => a.number),
    [1, 2],
  );
  assert.ok(pool[0].windows[0].forecast.current);
  assert.deepEqual(first.selected, ["pool:" + hash("resource-b")]);
  assert.equal(first.names["pool:" + hash("resource-a")], "same@example.org");
  assert.equal(first.names["pool:" + hash("resource-b")], "same@example.org");
  assert.equal(first.names['["h","codex"]'], "machine@example.org");
  assert.doesNotMatch(JSON.stringify([...store]), /@example|private-key|resource-[ab]/);
  status.accounts[1].active = true;
  assert.equal((await readCard(false)).selected.length, 2);
  status.routing.codex = false;
  assert.deepEqual((await readCard(false)).selected, []);
  machineReset += 10000;
  assert.equal((await readCard(false)).names['["h","codex"]'], undefined);
  const limitsCalls = () => calls.filter((c) => c.method.endsWith(".getResource"));
  assert.deepEqual(
    limitsCalls().map((c) => c.input.refresh),
    [false, false],
  );
  resources.reverse();
  disabled = true;
  const second = await readCard(true);
  assert.deepEqual(
    second.snapshot.pool.accounts.map((a) => a.status),
    ["error", "ok"],
  );
  assert.equal(second.snapshot.pool.accounts[1].accountId, hash("resource-b"));
  assert.deepEqual(
    limitsCalls()
      .slice(2)
      .map((c) => c.input.refresh),
    [true, true],
  );
  offline = true;
  const fallback = await readCard(true);
  assert.equal(fallback.selected, null);
  assert.ok(fallback.snapshot.pool.pollError);
  assert.equal(fallback.snapshot.hosts[0].providers[0].status, "ok");
  assert.deepEqual(fallback.names, { '["h","codex"]': "machine@example.org" });
  offline = false;
  disabled = false;
  downHost = true;
  const poolOnly = await readCard(true);
  assert.equal(poolOnly.snapshot.pool.accounts[1].windows[0].usedPercent, 60);
  assert.ok(poolOnly.snapshot.hosts[0].pollError);
  const observedAt = Date.now() - 600000;
  status.accounts[1].limitWindows = [
    { windowMinutes: 300, utilization: 0.61, resetAt: reset, observedAt },
    { windowMinutes: 10080, utilization: 0.2, resetAt: Date.now() - 10, observedAt },
  ];
  store.clear();
  disabled = true;
  const cold = contract.card.output.parse(await createReader({ sdk, storage }).readCard(false));
  const stale = cold.snapshot.pool.accounts.find((a) => a.accountId === hash("resource-a"));
  assert.equal(stale.status, "error");
  assert.equal(stale.measuredAt, observedAt);
  assert.deepEqual(
    stale.windows.map((w) => [w.usedPercent, w.forecast]),
    [[61, null]],
  );
  downHost = false;
  offline = true;
  store.clear();
  const withoutPool = await createReader({ sdk, storage }).readCard(false);
  assert.equal(withoutPool.snapshot.pool, undefined);
  assert.equal(withoutPool.snapshot.hosts[0].providers[0].status, "ok");
  assert.ok(calls.every((c) => c.pluginId === "account-pool"));
});
