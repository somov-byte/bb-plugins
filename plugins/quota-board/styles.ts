export const styles = `
.quotaBoard {
  --line:var(--border,#e1e3e7); --sub:var(--muted-foreground,#626974);
  --base:var(--background,#fff); --tint:color-mix(in srgb,currentColor 6%,transparent);
  font-family:inherit; position:fixed; z-index:95; bottom:46px; left:10px; pointer-events:auto;
  max-width:calc(100vw - 20px); max-height:calc(100dvh - 56px);
  display:flex; flex-direction:column; overflow:hidden; color:var(--foreground,#20242b);
  background:var(--base); border:1px solid var(--line); border-radius:13px;
  box-shadow:0 6px 32px #0002,0 2px 6px #0001; line-height:1.35; font-variant-numeric:tabular-nums;
}
.quotaBoard, .quotaBoard * {box-sizing:border-box}
.quotaBoard button, .quotaBoard select {
  display:inline-flex;align-items:center;justify-content:center;gap:.4em;
  color:inherit;font:inherit;cursor:pointer;border:none;background:transparent;
  padding:4px 7px;border-radius:6px;white-space:nowrap;min-height:26px;
}
.quotaBoard button:hover,.quotaBoard button[aria-pressed=true],.quotaBoard select:hover {background:var(--tint)}
.quotaBoard button:disabled {opacity:.45;cursor:default}
.quotaBoard button:focus-visible,.quotaBoard select:focus-visible {outline:2px solid #5593df;outline-offset:-2px}
.quotaBoard .grip {cursor:nesw-resize;touch-action:none;user-select:none;align-self:stretch;min-width:28px}
.quotaBoard .head,.quotaBoard .tools,.quotaBoard .tabs,.quotaBoard .name,.quotaBoard .sizes {display:flex;align-items:center;gap:4px}
.quotaBoard .head {padding:5px 5px 1px 12px}
.quotaBoard .head strong {font-size:1.04em;flex:1}
.quotaBoard .tools,.quotaBoard .tabs {padding:4px 8px 7px}
.quotaBoard .tabs {overflow-x:auto;flex:none}
.quotaBoard .tabs button[aria-pressed=true] {font-weight:600}
.quotaBoard .tools {border-top:1px solid var(--line);flex-wrap:wrap; padding:6px 8px}
.quotaBoard select {border:1px solid var(--line);background-color:var(--base);padding:2px 4px;max-width:100%}
.quotaBoard option {background:var(--base);color:var(--foreground,#20242b)}
.quotaBoard .sizes {margin-left:auto;gap:0}
.quotaBoard .sizes button {min-width:25px}
.quotaBoard .scroll {flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;border-top:1px solid var(--line);scrollbar-width:thin}
.quotaBoard .group {display:flex;justify-content:flex-start;font-weight:600;position:sticky;top:0;z-index:1;
  width:100%;border-radius:0;padding:6px 12px;border-bottom:1px solid var(--line);
  background:color-mix(in srgb,var(--foreground,#222) 4%,var(--base))}
.quotaBoard .group:hover {background:color-mix(in srgb,var(--foreground,#222) 8%,var(--base))}
.quotaBoard .group span {color:var(--sub);font-weight:400}
.quotaBoard .group span.selection {margin-left:auto;min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--foreground,#20242b);font-weight:500}
.quotaBoard .account[data-selected] {background:color-mix(in srgb,#109b76 8%,transparent);border-left:3px solid #109b76;padding-left:calc(1em - 3px)}
.quotaBoard .chosen {font-size:.88em;font-weight:600;padding:1px 5px;border-radius:5px;background:color-mix(in srgb,#109b76 16%,transparent);white-space:nowrap}
.quotaBoard .dot {width:.68em;height:.68em;border-radius:50%}
.quotaBoard .list {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,26em),1fr))}
.quotaBoard .account {min-width:0;padding:.5em 1em .6em;border-bottom:1px solid var(--line);box-shadow:1px 0 var(--line)}
.quotaBoard .name {justify-content:space-between;flex-wrap:wrap;margin-bottom:3px}
.quotaBoard .name b {font-weight:600;overflow-wrap:anywhere;user-select:text}
.quotaBoard .sub,.quotaBoard .name span {color:var(--sub);font-size:.94em}
.quotaBoard .name span {margin-left:auto;overflow-wrap:anywhere}
.quotaBoard .window {display:grid;grid-template-columns:3em minmax(1em,1fr) 3.45em 5.1em;gap:.5em;align-items:center}
.quotaBoard .window>span:first-child {white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.quotaBoard .bar {height:.45em;background:color-mix(in srgb,currentColor 11%,transparent);border-radius:1em;overflow:hidden}
.quotaBoard .bar i {display:block;height:100%;border-radius:inherit;background:var(--tone)}
.quotaBoard .window strong {text-align:right;font-weight:550}
.quotaBoard .window time {text-align:right;white-space:nowrap}
.quotaBoard .message {padding:8px 12px;overflow-wrap:anywhere}
.quotaBoard .warn {color:light-dark(#ae4915,#ffab69)}
.quotaBoard .dropped {color:light-dark(#c0262d,#ff8a8f);font-weight:600}
.quotaBoard svg {flex:none}
`;
