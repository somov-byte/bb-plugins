import { createRoot } from "react-dom/client";
import { Card } from "./card";
import type { Data } from "./server";
import type { PoolAccount } from "./upstream/shared/contract";
const names: Data["names"] = {};
async function demo(): Promise<Data> {
  const now = Date.now();
  const accounts: PoolAccount[] = [];
  const counts = [0, 0];
  for (const [i, who] of [
    "olga",
    "anna",
    "boris",
    "anna",
    "daria",
    "alex",
    "tim",
    "maria",
    "max",
    "ksenia",
    "andrey",
    "zoya",
  ].entries()) {
    const n = [0, 7, 8, 9, 10].includes(i) ? 0 : 1;
    const providerId = n ? "codex" : "claude-code";
    names["pool:" + i] = who + "@example.org";
    accounts.push({
      providerId,
      accountId: String(i),
      number: ++counts[n],
      count: n ? 7 : 5,
      status: "ok",
      message: null,
      measuredAt: now,
      checkedAt: now,
      planLabel: n ? "Team" : "Max",
      planMultiplier: null,
      windows: ["Current session", "Weekly limit"].map((label, j) => {
        const usedPercent =
          [
            [0, 0],
            [60, 9],
            [49, 50],
            [79, 80],
            [100, 0],
            [22, 12],
          ][i]?.[j] ?? (i * 17 + j * 13 + 15) % 101;
        const projectedPercent = usedPercent + 30;
        return {
          label,
          usedPercent,
          model: null,
          cost: null,
          pace: null,
          durationMs: (j ? 168 : 5) * 3600000,
          resetsAt: i === 4 && j === 1 ? null : now + (j ? 420000000 : 11200000) - i * 600000,
          forecast:
            i < 2 || (i === 4 && j === 1)
              ? null
              : {
                  status: "running",
                  main: "current",
                  current: { projectedPercent, runOutAt: projectedPercent > 100 ? now + 1200000 : null },
                  warning: projectedPercent > 100,
                  learned: null,
                  early: false,
                },
        };
      }),
    });
  }
  const providers = accounts.slice(0, 2).map(({ accountId, number, count, ...p }) => {
    names[JSON.stringify(["demo", p.providerId])] = names["pool:" + accountId];
    return p;
  });
  return {
    names,
    selected: ["pool:7", "pool:5"],
    dropped: typeof location !== "undefined" && location.hash === "#dropped" ? ["pool:3"] : [],
    snapshot: {
      polledAt: now,
      pollError: null,
      recentCompactions: [],
      pool: { accounts, polledAt: now, pollError: null, position: "first" },
      hosts: [
        {
          hostId: "demo",
          name: document.documentElement.lang === "ru" ? "Ноутбук" : "Laptop",
          connected: true,
          primary: true,
          polledAt: now,
          pollError: null,
          providers,
        },
      ],
    },
  };
}
if (location.hash === "#wide") localStorage.setItem("quota-board.view.1", JSON.stringify({ expanded: true }));
const root = createRoot(document.getElementById("root")!);
const forecast = document.querySelector<HTMLInputElement>("#forecast")!;
const colors = document.querySelector<HTMLSelectElement>("#colors")!;
function close() {
  root.render(null);
}
function open() {
  root.render(
    <Card
      lang={document.documentElement.lang === "ru" ? "ru" : "en"}
      close={close}
      load={demo}
      showRunOut={forecast.checked}
      colorMode={colors.value === "forecast" ? "forecast" : "remaining"}
    />,
  );
}
colors.addEventListener("change", open);
forecast.addEventListener("change", open);
document.querySelector("#open")!.addEventListener("click", open);
open();
