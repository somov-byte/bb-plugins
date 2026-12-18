import { definePluginApp, useRpc, useSettings } from "@get-bb/plugin-sdk/app";
import { useCallback, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { contract } from "./server";
import { Card } from "./card";

let open = false;
const listeners = new Set<() => void>();
function toggle() {
  open = !open;
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function Overlay() {
  const visible = useSyncExternalStore(subscribe, () => open);
  const { values } = useSettings();
  const showRunOut = values?.showRunOut === true;
  const colorMode = values?.colorMode === "forecast" ? "forecast" : "remaining";
  const rpc = useRpc<typeof contract>();
  const current = useRef(rpc);
  current.current = rpc;
  const load = useCallback((refresh: boolean) => current.current.call("card", { refresh }), []);
  return visible
    ? createPortal(
        <Card load={load} close={toggle} showRunOut={showRunOut} colorMode={colorMode} />,
        document.body,
      )
    : null;
}
export default definePluginApp((app) => {
  app.experimental_sidebarFooter.register({
    kind: "action",
    id: "accounts",
    icon: "Users",
    label: "Quota Board",
    onActivate: toggle,
  });
  app.slots.experimental_appOverlay({ id: "accounts", component: Overlay });
});
