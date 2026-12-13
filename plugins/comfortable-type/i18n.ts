import type { ControlKey, Preferences, PresetId } from "./preferences";

export function resolveLanguage(choice: Preferences["language"], locale: string) {
  if (choice !== "auto") return choice;
  return /^ru(?:-|$)/i.test(locale) ? "ru" : "en";
}

const en = {
  title: "Text Size",
  description: "Changes appear immediately in the chat list and conversation.",
  language: "Interface language",
  auto: "Auto",
  close: "Close text size settings",
  enable: "Apply sizes",
  advanced: "Code and spacing",
  labels: {
    sidebarSize: "Chat list",
    chatSize: "Messages and input",
    chatWidth: "Chat width",
    codeSize: "Code",
    rowHeight: "Chat list row height",
    lineHeight: "Message line spacing",
  } satisfies Record<ControlKey, string>,
  presetsTitle: "Presets",
  presets: {
    overview: { name: "Compact", description: "Fit more chats on screen" },
    balanced: { name: "Balanced", description: "For everyday use" },
    reading: { name: "Reading", description: "Larger text and more space between lines" },
  } satisfies Record<PresetId, { name: string; description: string }>,
  custom: "Custom",
  off: "Off",
  reset: "Reset",
  saved: "Saved on this device",
  temporary: "This window only",
  readError: "Storage is unavailable. Settings will last until you close this window.",
  writeError: "Couldn’t save changes. They’ll last until you close this window.",
};

const ru: typeof en = {
  title: "Размер текста",
  description: "Изменения видны сразу в списке чатов и переписке.",
  language: "Язык интерфейса",
  auto: "Авто",
  close: "Закрыть настройки размеров",
  enable: "Применять размеры",
  advanced: "Код и интервалы",
  labels: {
    sidebarSize: "Список чатов",
    chatSize: "Сообщения и поле ввода",
    chatWidth: "Ширина чата",
    codeSize: "Код",
    rowHeight: "Высота строки в списке чатов",
    lineHeight: "Межстрочный интервал сообщений",
  },
  presetsTitle: "Быстрый выбор",
  presets: {
    overview: { name: "Обзор", description: "Больше чатов на экране" },
    balanced: { name: "Баланс", description: "Для повседневной работы" },
    reading: { name: "Чтение", description: "Крупный текст, свободные строки" },
  },
  custom: "Свои настройки",
  off: "Выключено",
  reset: "Сбросить",
  saved: "Сохранено на устройстве",
  temporary: "Только в этом окне",
  readError: "Хранилище недоступно. Настройки работают до закрытия окна.",
  writeError: "Не удалось сохранить. Изменения действуют до закрытия окна.",
};

export const messages = { en, ru };
