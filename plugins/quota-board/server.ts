import { defineRpcContract, type BbPluginApi } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { snapshotSchema } from "./upstream/shared/contract";
import { Storage } from "./upstream/server/storage";
import { Poller, readHosts, toSnapshot, TICK_CRON } from "./upstream/server/poller";
import { PoolPoller, readPool, poolAccountId, ACCOUNT_POOL_PLUGIN_ID } from "./upstream/server/pool";

const inventory = z.object({
  resources: z.array(
    z.object({
      id: z.string(),
      providerId: z.string(),
      label: z.string(),
    }),
  ),
});
const lastWindows = z.array(
  z.object({
    windowMinutes: z.number().positive(),
    utilization: z.number().nonnegative().nullable(),
    resetAt: z.number().nullable(),
    observedAt: z.number().positive(),
  }),
);
const statusSchema = z.object({
  accepting: z.boolean(),
  routing: z.object({ claude: z.boolean(), codex: z.boolean() }),
  accounts: z.array(
    z.object({
      id: z.string(),
      provider: z.string(),
      active: z.boolean(),
      enabled: z.boolean(),
      // "error" means the sign-in was revoked or expired and needs a new login.
      status: z.string().catch(""),
      limitWindows: lastWindows.catch([]),
    }),
  ),
});
const card = z.object({
  selected: z.array(z.string()).nullable(),
  dropped: z.array(z.string()).catch([]),
  snapshot: snapshotSchema,
  names: z.record(z.string(), z.string()),
});
export type Data = z.infer<typeof card>;
export const contract = defineRpcContract({
  card: { input: z.object({ refresh: z.boolean() }), output: card },
});

export function createReader(bb: BbPluginApi) {
  const storage = new Storage(bb.storage.kv);
  // Pollers share in-flight reads and maintain independent per-source backoff.
  const common = { storage, intervalMinutes: async () => 2, invalidate: () => {} };
  const hosts = new Poller({
    ...common,
    usageLimits: (args) => bb.sdk.system.usageLimits(args),
    hosts: () => bb.sdk.hosts.list(),
    primaryHostId: async () => (await bb.sdk.system.config()).primaryHostId,
  });
  const pooler = new PoolPoller({
    ...common,
    setting: async () => "first",
    rpc: (method, input, outputSchema) =>
      bb.sdk.plugins.callRpc({ pluginId: ACCOUNT_POOL_PLUGIN_ID, method, input, outputSchema }),
  });
  async function tick() {
    // A machine can be offline while pool usage is available, and vice versa.
    await Promise.all([hosts.tick().catch(() => undefined), pooler.tick()]);
  }
  async function readCard(refresh: boolean, signal?: AbortSignal): Promise<Data> {
    if (refresh) await Promise.all([hosts.poll(), pooler.poll(true)]);
    else await tick();
    const now = Date.now();
    const [machines, pool] = await Promise.all([readHosts(storage), readPool(storage, "first", now)]);
    const snapshot = toSnapshot(machines, [], now);
    if (
      pool &&
      (pool.accounts.length ||
        (pool.pollError &&
          !machines.some((h) => h.latest.providers.some((p) => p.status === "ok" && p.windows.length))))
    ) {
      snapshot.pool = pool;
      snapshot.polledAt ??= pool.polledAt;
    }
    return decorate(bb, snapshot, signal);
  }
  return { tick, readCard };
}

async function decorate(bb: BbPluginApi, snapshot: Data["snapshot"], signal?: AbortSignal): Promise<Data> {
  const names: Record<string, string> = {};
  const dropped: string[] = [];
  const pool = snapshot.pool;
  // Resolve labels only in memory. Never send raw pool ids or account keys.
  async function poolNames() {
    if (!pool?.accounts.length) return;
    const { resources } = await bb.sdk.plugins.callRpc({
      pluginId: ACCOUNT_POOL_PLUGIN_ID,
      method: "provider-usage.v1.listResources",
      input: {},
      outputSchema: inventory,
      signal,
    });
    for (const r of resources) {
      const id = poolAccountId(r.id);
      if (r.label.trim() && pool.accounts.some((a) => a.accountId === id && a.providerId === r.providerId))
        names["pool:" + id] = r.label.trim();
    }
  }
  // Active is the starting set for new conversations, not a per-thread binding.
  // Keep the names and limits usable when this optional Pooler RPC is missing.
  async function selection() {
    if (!pool?.accounts.length) return [];
    const state = await bb.sdk.plugins.callRpc({
      pluginId: ACCOUNT_POOL_PLUGIN_ID,
      method: "status.get",
      input: null,
      outputSchema: statusSchema,
      signal,
    });
    return state.accounts.flatMap((a) => {
      if (a.provider !== "claude" && a.provider !== "codex") return [];
      const id = poolAccountId(a.id);
      const providerId = a.provider === "claude" ? "claude-code" : "codex";
      const row = pool.accounts.find((p) => p.accountId === id && p.providerId === providerId);
      if (!row) return [];
      if (a.enabled && a.status === "error") dropped.push("pool:" + id);
      // On a cold start our own history may be empty. Use dated observations
      // from the pool, retaining the failed status and never forecasting from them.
      if (row.status !== "ok" && !row.windows.length) {
        const observed = a.limitWindows.filter(
          (w) =>
            w.utilization !== null &&
            (w.windowMinutes === 300 || w.windowMinutes === 10080) &&
            (w.resetAt === null || w.resetAt > Date.now()),
        );
        if (observed.length) {
          row.measuredAt = Math.min(...observed.map((w) => w.observedAt));
          row.windows = observed.map((w) => ({
            label: w.windowMinutes === 300 ? "Current session" : "Weekly limit",
            usedPercent: Math.min(100, Math.round(w.utilization! * 100)),
            resetsAt: w.resetAt,
            durationMs: w.windowMinutes * 60000,
            forecast: null,
            pace: null,
            model: null,
            cost: null,
          }));
        }
      }
      return state.accepting && a.active && a.enabled && state.routing[a.provider] ? ["pool:" + id] : [];
    });
  }
  const [choice] = await Promise.allSettled([
    selection(),
    poolNames(),
    ...snapshot.hosts.map(async (host) => {
      if (!host.connected || host.pollError || !host.hostId) return;
      const usage = await bb.sdk.system.usageLimits({ hostId: host.hostId, refresh: false, signal });
      for (const p of host.providers) {
        const u = usage[p.providerId];
        if (p.status !== "ok" || u?.status !== "ok" || !u.accountEmail?.trim()) continue;
        // Do not label a previous sign-in's windows after the user switches accounts.
        if (
          p.windows.some(
            (w) =>
              !u.windows.some(
                (x) =>
                  x.label === w.label && (x.resetsAt === null ? null : Date.parse(x.resetsAt)) === w.resetsAt,
              ),
          )
        )
          continue;
        names[JSON.stringify([host.hostId, p.providerId])] = u.accountEmail.trim();
      }
    }),
  ]);
  return {
    snapshot,
    names,
    selected: choice.status === "fulfilled" ? choice.value : null,
    dropped,
  };
}

export default function plugin(bb: BbPluginApi) {
  bb.settings.define({
    colorMode: {
      type: "select",
      label: "Bar colors · Цвет полосок",
      options: ["remaining", "forecast"],
      experimental_optionLabels: { remaining: "Remaining · По остатку", forecast: "Forecast · По прогнозу" },
      default: "remaining",
      description:
        "Green above 50%, yellow from 21% to 50%, red at 20% or less. Forecast uses the pace of usage. По остатку — зелёный от 51%, жёлтый от 21 до 50%, красный до 20% включительно. По прогнозу — по темпу расходования.",
    },
    showRunOut: {
      type: "boolean",
      default: false,
      label: "Show run-out time · Прогноз исчерпания лимита",
      description:
        "Show when a limit may run out before reset. Если при текущем темпе лимит закончится до сброса, показывать предполагаемое время под полосой.",
    },
  });
  const { tick, readCard } = createReader(bb);
  bb.background.schedule("poll-limits", TICK_CRON, tick);
  bb.rpc.register(contract, {
    card: ({ refresh }, ctx) => readCard(refresh, ctx.experimental_signal),
  });
  bb.cli.register({
    name: "quota-board",
    summary: "Check Quota Board without printing logins",
    commands: [{ name: "check", summary: "Count available labels", usage: "bb quota-board check" }],
    async run(args) {
      if (args[0] !== "check") return { exitCode: 1, stderr: "bb quota-board check" };
      const { snapshot, names, selected } = card.parse(await readCard(false));
      const ids = Object.keys(names);
      return {
        exitCode: 0,
        stdout: JSON.stringify({
          pool: snapshot.pool?.accounts.length ?? 0,
          poolWithLimits:
            snapshot.pool?.accounts.filter((a) => a.status === "ok" && a.windows.length > 0).length ?? 0,
          poolLastKnown:
            snapshot.pool?.accounts.filter((a) => a.status !== "ok" && a.windows.length > 0).length ?? 0,
          hostWithLimits: snapshot.hosts
            .flatMap((h) => h.providers)
            .filter((p) => p.status === "ok" && p.windows.length > 0).length,
          selected:
            selected === null
              ? null
              : snapshot.pool?.accounts
                  .filter((a) => selected.includes("pool:" + a.accountId))
                  .map((a) => [a.providerId, a.number]),
          poolLabels: ids.filter((id) => id.startsWith("pool:")).length,
          hosts: snapshot.hosts.length,
          hostLabels: ids.filter((id) => id.startsWith("[")).length,
        }),
      };
    },
  });
}
