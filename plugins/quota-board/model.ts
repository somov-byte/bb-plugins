import type { Data } from "./server";
import { type IndicatorGroup } from "./upstream/app/indicator";
import { isPoolAccount } from "./upstream/app/pool";
import { STRINGS } from "./upstream/app/i18n";
import { providerName } from "./upstream/app/format";

export const orders = { groups: "По провайдерам", alpha: "По логину", original: "Порядок bb" };
export type Prefs = {
  order: keyof typeof orders;
  font: number;
  width: number;
  height: number;
  folded: string[];
  expanded: boolean;
};
export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(n)));
}
export function preferences(raw: unknown): Prefs {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Prefs>;
  return {
    order: r.order === "alpha" || r.order === "original" ? r.order : "groups",
    font: Number.isFinite(r.font) ? clamp(r.font!, 10, 20) : 12,
    width: Number.isFinite(r.width) ? clamp(r.width!, 300, 4000) : 402,
    height: Number.isFinite(r.height) ? clamp(r.height!, 236, 4000) : 680,
    folded: Array.isArray(r.folded) ? r.folded.filter((x) => typeof x === "string").slice(0, 100) : [],
    expanded: r.expanded === true,
  };
}

export function sections(
  group: IndicatorGroup,
  names: Data["names"],
  order: Prefs["order"],
  lang: "en" | "ru",
) {
  const collator = new Intl.Collator(lang, { sensitivity: "base", numeric: true });
  const rows = group.providers.map(({ provider: p, alsoOn }) => {
    const pooled = isPoolAccount(p);
    const id = pooled ? "pool:" + p.accountId : JSON.stringify([group.hostId, p.providerId]);
    const title = providerName(STRINGS[lang], p.providerId);
    const number = pooled && p.count > 1 ? (lang === "ru" ? " №" : " #") + p.number : "";
    const login = names[id];
    return { id, p, alsoOn, title, number, login, text: login || title + number };
  });
  type Section = { key: string; title: string; items: typeof rows };
  if (order !== "original")
    rows.sort(
      (a, b) => collator.compare(a.text, b.text) || collator.compare(a.title + a.number, b.title + b.number),
    );
  if (order !== "groups") return [{ key: "", title: "", items: rows }];
  const result = new Map<string, Section>();
  for (const row of rows) {
    const key = row.p.providerId;
    if (!result.has(key)) result.set(key, { key, title: row.title, items: [] });
    result.get(key)!.items.push(row);
  }
  return [...result.values()].sort((a, b) => collator.compare(a.title, b.title));
}
