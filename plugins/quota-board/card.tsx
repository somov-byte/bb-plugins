import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Data } from "./server";
import type { LimitWindow } from "./upstream/shared/contract";
import { planText } from "./upstream/shared/plan";
import { STRINGS, type Strings } from "./upstream/app/i18n";
import { indicatorView } from "./upstream/app/indicator";
import { windowView, windowNote, hostStale } from "./upstream/app/model";
import { isPoolAccount, poolStaleAt } from "./upstream/app/pool";
import {
  formatSpan,
  formatClock,
  formatRunOut,
  formatResetIn,
  shortWindowLabel,
  windowLabel,
  limitPercent,
  statusText,
} from "./upstream/app/format";
import { sections, preferences, orders, clamp, type Prefs } from "./model";
import { styles } from "./styles";

const colors = { normal: "#22b565", red: "#ef4444", amber: "#ec920d", muted: "#909499" };
type ColorMode = "remaining" | "forecast";

function remainingTone(usedPercent: number) {
  const left = clamp(100 - usedPercent, 0, 100);
  return left > 50 ? "normal" : left > 20 ? "amber" : "red";
}

function Meter({
  w,
  s,
  now,
  showRunOut,
  colorMode,
}: {
  w: LimitWindow;
  s: Strings;
  now: number;
  showRunOut: boolean;
  colorMode: ColorMode;
}) {
  const v = windowView(w, now);
  const pct = clamp(limitPercent(s, w.usedPercent), 0, 100);
  const idle = w.resetsAt === null && !w.usedPercent;
  const tone = colorMode === "forecast" ? v.tone : idle ? "muted" : remainingTone(w.usedPercent);
  const label = Object.hasOwn(s.shortWindow, w.label)
    ? shortWindowLabel(s, w.label, w.model)
    : windowLabel(s, w.label, w.model);
  const when =
    showRunOut && v.status === "out" && v.runOutAt !== null ? formatRunOut(s, v.runOutAt, now) : null;
  const reset = w.resetsAt === null ? "" : w.resetsAt <= now ? s.resetNow : formatSpan(s, w.resetsAt - now);
  const value = idle ? "—" : pct + "%";
  const note = showRunOut ? windowNote(s, v, now) : formatResetIn(s, w.resetsAt, now);
  const hint = [windowLabel(s, w.label, w.model), note].filter(Boolean).join(" · ");
  return (
    <div title={hint}>
      <div className="window" style={{ "--tone": colors[tone] } as CSSProperties}>
        <span>{label}</span>
        <span className="bar">
          <i style={{ width: idle ? "0%" : pct + "%" }} />
        </span>
        <strong style={pct === 0 && !idle && colorMode === "remaining" ? { color: colors[tone] } : undefined}>
          {value}
        </strong>
        <time title={w.resetsAt ? formatClock(s, w.resetsAt, now) : undefined}>{reset}</time>
      </div>
      {when && <div className="warn">{s.runsOutShort(when.time, when.weekday)}</div>}
    </div>
  );
}

const key = "quota-board.view.1";
function read() {
  try {
    return preferences(JSON.parse(localStorage.getItem(key) || "{}"));
  } catch {
    return preferences({});
  }
}
function Icon({ path }: { path: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
export function Card({
  lang = typeof navigator !== "undefined" && /^ru(-|$)/i.test(navigator.language) ? "ru" : "en",
  load,
  close,
  showRunOut,
  colorMode,
}: {
  lang?: "ru" | "en";
  load: (refresh: boolean) => Promise<Data>;
  close: () => void;
  showRunOut: boolean;
  colorMode: ColorMode;
}) {
  const [cfg, set] = useState(read);
  const latest = useRef(cfg);
  const [data, show] = useState<Data>();
  const [picked, pick] = useState<string | null>(null);
  const [now, tick] = useState(Date.now);
  const [error, fail] = useState(false);
  const [busy, wait] = useState(false);
  const running = useRef(false);
  const reload = useRef<() => void>(() => {});
  const drag = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    async function update(refresh = false) {
      if (running.current) return;
      running.current = true;
      wait(true);
      try {
        const result = await load(refresh);
        if (active) {
          show(result);
          fail(false);
          tick(Date.now());
        }
      } catch {
        if (active) fail(true);
      } finally {
        if (active) {
          running.current = false;
          wait(false);
        }
      }
    }
    reload.current = () => void update(true);
    void update();
    const timer = setInterval(() => {
      if (!document.hidden) void update();
    }, 60000);
    const clock = setInterval(() => tick(Date.now()), 15000);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !(e.target instanceof HTMLSelectElement)) close();
    };
    window.addEventListener("keydown", escape);
    return () => {
      active = false;
      running.current = false;
      clearInterval(timer);
      clearInterval(clock);
      window.removeEventListener("keydown", escape);
    };
  }, [load, close]);
  useEffect(() => {
    latest.current = cfg;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(cfg));
      } catch {}
    }, 120);
    return () => clearTimeout(t);
  }, [cfg]);
  useEffect(
    () => () => {
      try {
        localStorage.setItem(key, JSON.stringify(latest.current));
      } catch {}
    },
    [],
  );

  const view = indicatorView(data?.snapshot, now);
  const tab = view.groups.find((g) => g.hostId === picked) ?? view.defaultGroup;
  const host = tab && !tab.pool ? data?.snapshot.hosts.find((h) => h.hostId === tab.hostId) : undefined;
  const polled = tab?.pool ? data?.snapshot.pool?.polledAt : host?.polledAt;
  const t = (en: string, ru: string) => (lang === "ru" ? ru : en);
  const s: Strings = { ...STRINGS[lang], percentMode: "left" };
  const grouped = cfg.order === "groups";
  const selected = new Set(tab?.pool && !error ? data?.selected : []);
  const dropped = new Set(error ? [] : (data?.dropped ?? []));
  const droppedHint = t(
    "Sign-in was revoked or expired. Sign in to this account again in Account Pooler.",
    "Вход отозван или истёк. Войдите в этот аккаунт заново в настройках пула.",
  );
  const choiceHint = t(
    "The pool selects this account for new chats. Existing chats may use other accounts.",
    "Пул выбирает этот аккаунт для новых чатов. Открытые чаты могут работать через другие аккаунты.",
  );
  const patch = (part: Partial<Prefs>) => set((prev) => preferences({ ...prev, ...part }));
  function resize(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    patch({
      expanded: false,
      width: Math.min(window.innerWidth - 20, d.width + e.clientX - d.x),
      height: Math.min(window.innerHeight - 56, d.height + d.y - e.clientY),
    });
  }
  return (
    <div
      ref={panel}
      role="dialog"
      aria-label={t("Account limits", "Лимиты аккаунтов")}
      className="quotaBoard"
      style={{
        width: cfg.expanded ? "calc(100vw - 20px)" : cfg.width,
        height: cfg.expanded ? "calc(100dvh - 56px)" : cfg.height,
        fontSize: cfg.font,
      }}
    >
      <style>{styles}</style>
      <div className="head">
        <strong>{t("Remaining", "Осталось")}</strong>
        <span className="sub" title={polled ? formatClock(s, polled, now) : undefined}>
          {polled ? formatSpan(s, now - polled) : ""}
        </span>
        <button title={t("Refresh limits", "Обновить лимиты")} disabled={busy} onClick={() => reload.current()}>
          <Icon path="M20 10a8 8 0 1 0-2 8 M20 4v6h-6" />
        </button>
        <button
          title={cfg.expanded ? t("Restore size", "Прежний размер") : t("Expand", "Развернуть")}
          aria-pressed={cfg.expanded}
          onClick={() => patch({ expanded: !cfg.expanded })}
        >
          <Icon
            path={cfg.expanded ? "M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5" : "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"}
          />
        </button>
        <button title={t("Close (Esc)", "Закрыть (Esc)")} onClick={close}>
          <Icon path="M6 6l12 12M6 18L18 6" />
        </button>
        <button
          className="grip"
          title={t(
            "Drag to resize. Double-click to restore the default size.",
            "Потяните за угол. Двойной щелчок вернёт исходный размер",
          )}
          aria-label={t("Use arrow keys to resize", "Размер окна, используйте стрелки")}
          onPointerDown={(e) => {
            const { width, height } = panel.current!.getBoundingClientRect();
            drag.current = { x: e.clientX, y: e.clientY, width, height };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={resize}
          onLostPointerCapture={() => (drag.current = null)}
          onDoubleClick={() => patch({ expanded: false, width: 402, height: 680 })}
          onKeyDown={(e) => {
            const box = panel.current!.getBoundingClientRect();
            if (!e.key.startsWith("Arrow")) return;
            e.preventDefault();
            patch({
              expanded: false,
              width: Math.min(
                innerWidth - 20,
                box.width + (e.key === "ArrowRight" ? 24 : e.key === "ArrowLeft" ? -24 : 0),
              ),
              height: Math.min(
                innerHeight - 56,
                box.height + (e.key === "ArrowUp" ? 24 : e.key === "ArrowDown" ? -24 : 0),
              ),
            });
          }}
        >
          <Icon path="M4 4h16v16M20 4L5 19" />
        </button>
      </div>
      {view.groups.length > 0 && (
        <div className="tabs">
          {view.groups.map((g) => (
            <button key={g.hostId} aria-pressed={g === tab} onClick={() => pick(g.hostId)}>
              {g.pool ? s.poolTab : g.hostName} <span className="sub">{g.providers.length}</span>
              {g.pool && dropped.size > 0 && (
                <span className="dropped" title={droppedHint}>
                  {" "}⚠ {dropped.size}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      <div className="scroll" key={JSON.stringify([tab?.hostId, cfg.order])}>
        {error && (
          <div className="warn message">
            {t("Could not refresh limits. Try again.", "Не удалось обновить лимиты. Повторите попытку.")}
          </div>
        )}
        {!tab && !error && <div className="message">{data ? s.noLimitsData : s.loading}</div>}
        {host && hostStale(host) && (
          <div className="message warn">
            {t(
              "Machine unavailable. Showing the last reading.",
              "Компьютер недоступен. Показаны последние данные.",
            )}
          </div>
        )}
        {tab?.pool && dropped.size > 0 && (
          <div className="message dropped" title={droppedHint}>
            ⚠ {t("Dropped from the pool", "Выпали из пула")}: {dropped.size}.{" "}
            {t("A new sign-in is needed.", "Нужен повторный вход.")}
          </div>
        )}
        {tab?.pool && data?.snapshot.pool?.pollError && (
          <div className="message warn">{t("Could not refresh the pool.", "Не удалось обновить пул.")}</div>
        )}
        {tab?.pool && !error && tab.providers.length > 0 && !selected.size && (
          <div className="message sub">
            {data?.selected == null
              ? t("Pool selection unavailable", "Не удалось узнать выбор пула")
              : t(
                  "No displayed account is selected for new chats",
                  "Среди показанных аккаунтов нет выбранных для новых чатов",
                )}
          </div>
        )}
        {tab && !tab.providers.length && <div className="message">{s.noLimitsData}</div>}
        {tab &&
          sections(tab, data!.names, cfg.order, lang).map(({ key, title, items }) => {
            const foldKey = JSON.stringify([tab.pool, key]);
            const folded = grouped && cfg.folded.includes(foldKey);
            const chosen = items.filter((row) => selected.has(row.id));
            const summary = chosen.length === 1 ? chosen[0].text : chosen.length + t(" accounts", " акк.");
            return (
              <div key={key}>
                {grouped && (
                  <button
                    className="group"
                    aria-expanded={!folded}
                    onClick={() =>
                      patch({
                        folded: folded ? cfg.folded.filter((k) => k !== foldKey) : [...cfg.folded, foldKey],
                      })
                    }
                  >
                    <Icon path={folded ? "M9 6l6 6-6 6" : "M6 9l6 6 6-6"} />
                    <i
                      className="dot"
                      style={{
                        background: key === "claude-code" ? "#d67850" : key === "codex" ? "#16977c" : "#8293ab",
                      }}
                    />
                    {title} <span>{items.length}</span>
                    {chosen.length > 0 && (
                      <span
                        className="selection"
                        title={choiceHint + " " + chosen.map((r) => r.text + r.number).join(", ")}
                      >
                        ✓ {summary}
                      </span>
                    )}
                  </button>
                )}
                {!folded && (
                  <div className="list">
                    {items.map(({ p, id, title, number, login, text, alsoOn }) => {
                      const stale = isPoolAccount(p) && p.windows.length ? poolStaleAt(p, now) : null;
                      const badge = [
                        login && ((grouped ? "" : title) + number).trim(),
                        planText(p.planLabel, p.planMultiplier),
                      ]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <div key={id} className="account" data-selected={selected.has(id) || undefined}>
                          <div className="name" title={[title + number, ...alsoOn].join(" · ")}>
                            <b>{text}</b>
                            {selected.has(id) && (
                              <small className="chosen" title={choiceHint}>
                                ✓ {t("Pool pick", "Выбран пулом")}
                              </small>
                            )}
                            <span>{badge}</span>
                          </div>
                          {dropped.has(id) ? (
                            <div className="dropped" title={droppedHint}>
                              ⚠ {t("Signed out, sign in again", "Вход слетел, нужен повторный вход")}
                            </div>
                          ) : stale !== null ? (
                            <div className="warn">
                              {t("Last reading", "Последние данные от")} {formatClock(s, stale, now)}
                            </div>
                          ) : p.status !== "ok" ? (
                            <div className="warn">
                              {p.status === "error"
                                ? t("Limits unavailable", "Не удалось получить лимиты")
                                : statusText(s, p.status)}
                            </div>
                          ) : null}
                          {p.windows.map((w) => (
                            <Meter
                              key={JSON.stringify([w.label, w.model])}
                              w={w}
                              s={s}
                              showRunOut={showRunOut}
                              colorMode={colorMode}
                              now={now}
                            />
                          ))}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
      </div>
      <div className="tools">
        <select
          aria-label={t("Account order", "Порядок аккаунтов")}
          value={cfg.order}
          onChange={(e) => patch({ order: e.target.value as Prefs["order"] })}
        >
          {Object.entries(
            lang === "ru" ? orders : { groups: "By provider", alpha: "By login", original: "BB order" },
          ).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <div className="sizes">
          <button
            title={t("Decrease font size", "Уменьшить шрифт")}
            disabled={cfg.font <= 10}
            onClick={() => patch({ font: cfg.font - 1 })}
          >
            A−
          </button>
          <button title={t("Reset to 12 pixels", "Вернуть 12 пикселей")} onClick={() => patch({ font: 12 })}>
            {cfg.font}
          </button>
          <button
            title={t("Increase font size", "Увеличить шрифт")}
            disabled={cfg.font >= 20}
            onClick={() => patch({ font: cfg.font + 1 })}
          >
            A+
          </button>
        </div>
      </div>
    </div>
  );
}
