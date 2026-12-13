export const STORAGE_KEY = "bb.comfortable-type.v1";

export const controls = [
  { key: "sidebarSize", label: "Список чатов", min: 10, max: 18, step: 1, unit: "px", css: "--comfortable-sidebar-size", group: "main" },
  { key: "chatSize", label: "Сообщения и поле ввода", min: 14, max: 28, step: 1, unit: "px", css: "--comfortable-chat-size", group: "main" },
  { key: "codeSize", label: "Код", min: 11, max: 24, step: 1, unit: "px", css: "--comfortable-code-size", group: "advanced" },
  { key: "rowHeight", label: "Высота строки в списке чатов", min: 24, max: 40, step: 1, unit: "px", css: "--comfortable-sidebar-row-height", group: "advanced" },
  { key: "lineHeight", label: "Межстрочный интервал сообщений", min: 1.3, max: 2, step: 0.05, unit: "", css: "--comfortable-chat-line-height", group: "advanced" },
  { key: "chatWidth", label: "Ширина чата", min: 720, max: 1600, step: 40, unit: "px", css: "--comfortable-chat-width", group: "main" },
] as const;

export type ControlKey = (typeof controls)[number]["key"];
export type Preferences = Record<ControlKey, number> & { enabled: boolean };
export const defaults: Preferences = Object.freeze({
  sidebarSize: 13, chatSize: 18, codeSize: 15, rowHeight: 26, lineHeight: 1.6, chatWidth: 1120, enabled: true,
});

export const presets: readonly {
  id: string; name: string; description: string; settings: Preferences;
}[] = [
  {
    id: "overview", name: "Обзор", description: "Больше чатов на экране",
    settings: { sidebarSize: 12, chatSize: 16, codeSize: 14, rowHeight: 24, lineHeight: 1.5, chatWidth: 1280, enabled: true },
  },
  {
    id: "balanced", name: "Баланс", description: "Для повседневной работы",
    settings: { ...defaults },
  },
  {
    id: "reading", name: "Чтение", description: "Крупный текст, свободные строки",
    settings: { sidebarSize: 12, chatSize: 21, codeSize: 16, rowHeight: 26, lineHeight: 1.7, chatWidth: 960, enabled: true },
  },
];

export function normalize(input: unknown): Preferences {
  const result = { ...defaults };
  if (!input || typeof input !== "object" || Array.isArray(input)) return result;
  const record = input as Record<string, unknown>;
  if (typeof record.enabled === "boolean") result.enabled = record.enabled;
  for (const control of controls) {
    const value = record[control.key];
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    const clamped = Math.min(control.max, Math.max(control.min, value));
    result[control.key] = Number((control.min + Math.round((clamped - control.min) / control.step) * control.step).toFixed(2));
  }
  return result;
}

export function decode(raw: string | null): Preferences {
  try {
    const envelope = JSON.parse(raw ?? "null");
    return envelope?.version === 1 ? normalize(envelope.settings) : { ...defaults };
  } catch { return { ...defaults }; }
}

export function encode(settings: Preferences): string {
  return JSON.stringify({ version: 1, settings: normalize(settings) });
}
