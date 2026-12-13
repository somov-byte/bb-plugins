import { controls, normalize, type Preferences } from "./preferences";

const baseTheme = "/*\n * BB: compact sidebar, large conversation.\n * Based on BB's default palette: colors and font families stay inherited.\n * Sizes below are CSS pixels at 100% window zoom (Ctrl+0).\n * Uses BB's current data attributes; recheck after major UI updates.\n */\n\n:root,\n.light {\n  --comfortable-sidebar-size: 13px;\n  --comfortable-sidebar-caption-size: 12px;\n  --comfortable-sidebar-row-height: 26px;\n  --comfortable-chat-size: 18px;\n  --comfortable-chat-line-height: 1.6;\n  --comfortable-code-size: 15px;\n}\n\n.dark {\n  /* The default dark palette and the size settings above remain inherited. */\n}\n\n/* Left sidebar only. Avoid changing the root rem size or window zoom. */\n[data-sidebar=\"sidebar\"] {\n  --text-2xs: 11px;\n  --text-xs: var(--comfortable-sidebar-caption-size);\n  --text-xs--line-height: 1.4;\n  --text-sm: var(--comfortable-sidebar-size);\n  --text-sm--line-height: 1.45;\n  --text-base: var(--comfortable-sidebar-size);\n  --text-base--line-height: 1.45;\n  font-size: var(--comfortable-sidebar-size);\n}\n\n[data-sidebar=\"sidebar\"] .bb-thread-title {\n  font-size: var(--comfortable-sidebar-size);\n  line-height: 1.45;\n}\n\n/* Keep touch targets at BB's normal size on phones and tablets. */\n@media (hover: hover) and (pointer: fine) {\n  [data-sidebar=\"sidebar\"] {\n    --bb-sidebar-row-height: var(--comfortable-sidebar-row-height);\n  }\n}\n\n/* Message content only: leave tool logs, navigation and settings at normal size.\n * Local text tokens also reach the explicit text-sm classes inside markdown\n * and user bubbles. Small action labels keep BB's normal xs token.\n */\n[data-message-column] {\n  --text-sm: var(--comfortable-chat-size);\n  --text-sm--line-height: var(--comfortable-chat-line-height);\n  --text-base: calc(var(--comfortable-chat-size) + 2px);\n  --text-base--line-height: 1.5;\n  --text-lg: calc(var(--comfortable-chat-size) + 6px);\n  --text-lg--line-height: 1.35;\n  font-size: var(--comfortable-chat-size);\n  line-height: var(--comfortable-chat-line-height);\n}\n\n[data-message-column] [data-markdown-preview] {\n  font-size: var(--comfortable-chat-size);\n  line-height: var(--comfortable-chat-line-height);\n}\n\n[data-message-column] [data-markdown-preview] :is(h1, h2, h3, h4) {\n  line-height: 1.35;\n}\n\n[data-message-column] [data-markdown-preview] pre,\n[data-message-column] [data-markdown-preview] pre code {\n  font-size: var(--comfortable-code-size);\n  line-height: 1.5;\n}\n\n[data-message-column] [data-markdown-preview] code:not(pre code) {\n  font-size: 0.9em;\n}\n\n/* Match the typing area to the conversation, without enlarging its buttons. */\n[data-app-composer] textarea,\n[data-app-composer] [contenteditable=\"true\"] {\n  font-size: var(--comfortable-chat-size);\n  line-height: var(--comfortable-chat-line-height);\n}\n";

export function renderTheme(input: Preferences): string {
  const settings = normalize(input);
  if (!settings.enabled) return "";
  const variables = controls.map(control => `${control.css}: ${settings[control.key]}${control.unit} !important;`);
  variables.push(`--comfortable-sidebar-caption-size: ${Math.max(10, settings.sidebarSize - 1)}px !important;`);
  return `${baseTheme}\n:root, .light {\n${variables.join("\n")}\n}\n
/* BB's built-in syntax renderer uses inherited tokens inside a shadow root. */
[data-thread-window] [class~="max-w-[760px]"] {
  max-width: min(100%, var(--comfortable-chat-width)) !important;
}
/* Preserve room for BB's pinned context card (18rem + its 1.5rem gutter).
 * Match BB's centering rule to the chosen width, capped at one card's width.
 */
[data-thread-window]:has([data-scroll-overlay] [data-thread-context-card]:not([hidden])) [data-page-scroll-viewport] > div {
  padding-inline-end: min(19.5rem, max(0px, calc(var(--comfortable-chat-width) + 39rem - 100%))) !important;
}
[data-message-column] [data-bb-source-code-line-number] {
  --diffs-font-size: var(--comfortable-code-size) !important;
  --diffs-line-height: calc(var(--comfortable-code-size) * 1.5) !important;
}
`;
}
