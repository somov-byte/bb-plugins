import { useId, useSyncExternalStore, type CSSProperties } from "react";
import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { controls, presets, STORAGE_KEY, type ControlKey } from "./preferences";
import { createPreferenceStore } from "./store";
import { renderTheme } from "./theme";
import { SettingsList } from "./components/ui/settings-section";
import "./app.css";

let store: ReturnType<typeof createPreferenceStore> | undefined;
function getStore() {
  return store ??= createPreferenceStore({
    read: () => localStorage.getItem(STORAGE_KEY),
    write: value => localStorage.setItem(STORAGE_KEY, value),
    listen(notify) {
      const onStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY || event.key === null) notify(event.newValue);
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    },
  });
}

function Controls() {
  const prefix = useId();
  const current = getStore();
  const { settings, error } = useSyncExternalStore(current.subscribe, current.getSnapshot);
  const change = (key: ControlKey, value: number) => current.update({ [key]: value });
  const activePreset = settings.enabled ? presets.find(preset => controls.every(control => settings[control.key] === preset.settings[control.key])) : undefined;
  const renderSlider = (control: (typeof controls)[number]) => {
    const id = `${prefix}-${control.key}`;
    const value = settings[control.key];
    const shown = `${value.toLocaleString("ru-RU", { maximumFractionDigits: 2 })}${control.unit ? ` ${control.unit}` : ""}`;
    const progress = `${(value - control.min) / (control.max - control.min) * 100}%`;
    return <div className="ct-control" key={control.key}>
      <div className="ct-label-row"><label htmlFor={id}>{control.label}</label><output htmlFor={id}>{shown}</output></div>
      <input id={id} type="range" min={control.min} max={control.max} step={control.step} value={value}
        style={{ "--ct-progress": progress } as CSSProperties}
        aria-valuetext={shown} disabled={!settings.enabled}
        onChange={event => change(control.key, event.currentTarget.valueAsNumber)} />
    </div>;
  };
  return <div className="ct-controls">
    <label className="ct-enable">
      <input type="checkbox" checked={settings.enabled} onChange={event => current.update({ enabled: event.target.checked })} />
      Применять размеры
    </label>
    <div className="ct-sliders" aria-disabled={!settings.enabled}>
      {controls.filter(control => control.group === "main").map(renderSlider)}
    </div>
    <details className="ct-advanced">
      <summary>Код и интервалы</summary>
      <div className="ct-sliders" aria-disabled={!settings.enabled}>{controls.filter(control => control.group === "advanced").map(renderSlider)}</div>
    </details>
    {error && <p className="ct-error" role="alert">{error}</p>}
    <section className="ct-presets" aria-label="Быстрые пресеты">
      <div className="ct-presets-heading"><span>Быстрый выбор</span><span className="ct-preset-status">{settings.enabled ? activePreset?.name ?? "Свои настройки" : "Выключено"}</span></div>
      <div className="ct-preset-grid">
        {presets.map(preset => <button key={preset.id} type="button" className="ct-preset"
          aria-label={preset.name} title={preset.description} aria-pressed={activePreset?.id === preset.id}
          aria-describedby={`${prefix}-${preset.id}-description`}
          onClick={() => current.update(preset.settings)}>
          <span className="ct-preset-sample" aria-hidden="true" style={{ fontSize: preset.settings.chatSize }}>Аа</span>
          <span className="ct-preset-name">{preset.name}</span>
          <span className="ct-preset-description" id={`${prefix}-${preset.id}-description`}>{preset.description}</span>
        </button>)}
      </div>
    </section>
    <div className="ct-bottom">
      <span className="ct-hint">{error ? "Только в этом окне" : "Сохранено на устройстве"}</span>
      <button type="button" className="ct-button" onClick={() => current.reset()}>Сбросить</button>
    </div>
  </div>;
}

function FooterControls({ dismiss }: { dismiss: () => void }) {
  return <section className="ct-popover" aria-label="Размер текста">
    <div className="ct-heading"><strong>Размер текста</strong><button type="button" className="ct-close" aria-label="Закрыть настройки размеров" onClick={dismiss}>×</button></div>
    <Controls />
  </section>;
}

function SizesPage() {
  return <div className="ct-page"><div className="ct-page-inner"><Controls /></div></div>;
}

function SettingsControls() {
  return <SettingsList><div role="listitem"><Controls /></div></SettingsList>;
}

export default definePluginApp(app => {
  app.contentScripts.register({
    id: "text-sizes",
    mount({ signal }) {
      const style = document.createElement("style");
      style.dataset.comfortableType = "";
      const current = getStore();
      const apply = () => { style.textContent = renderTheme(current.getSnapshot().settings); };
      const unsubscribe = current.subscribe(apply);
      apply();
      document.head.append(style);
      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        unsubscribe();
        style.remove();
        signal.removeEventListener("abort", cleanup);
      };
      signal.addEventListener("abort", cleanup, { once: true });
      return cleanup;
    },
  });
  app.experimental_sidebarFooter.register({ id: "text-sizes", kind: "disclosure", label: "Размер текста", icon: "SlidersHorizontal", component: FooterControls });
  app.slots.settingsSection({ id: "sizes", title: "Размер текста", description: "Изменения видны сразу в списке чатов и переписке.", component: SettingsControls });
  app.slots.navPanel({ id: "sizes", path: "sizes", title: "Размер текста", icon: "SlidersHorizontal", experimental_hideFromNavigation: true, component: SizesPage });
});
