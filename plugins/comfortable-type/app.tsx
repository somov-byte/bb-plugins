import { useId, useSyncExternalStore, type CSSProperties } from "react";
import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { controls, presets, STORAGE_KEY, type ControlKey } from "./preferences";
import { createPreferenceStore } from "./store";
import { messages, resolveLanguage } from "./i18n";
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

function watchLanguage(notify: () => void) {
  window.addEventListener("languagechange", notify);
  return () => window.removeEventListener("languagechange", notify);
}

function Controls({ dismiss, inSettings = false }: { dismiss?: () => void; inSettings?: boolean }) {
  const prefix = useId();
  const current = getStore();
  const { settings, error } = useSyncExternalStore(current.subscribe, current.getSnapshot);
  const locale = useSyncExternalStore(watchLanguage, () => navigator.language);
  const lang = resolveLanguage(settings.language, locale);
  const t = messages[lang];
  const change = (key: ControlKey, value: number) => current.update({ [key]: value });
  const activePreset = settings.enabled ? presets.find(preset => controls.every(control => settings[control.key] === preset.settings[control.key])) : undefined;
  const renderSlider = (control: (typeof controls)[number]) => {
    const id = `${prefix}-${control.key}`;
    const value = settings[control.key];
    const shown = `${value.toLocaleString(lang, { maximumFractionDigits: 2 })}${control.unit ? ` ${control.unit}` : ""}`;
    const progress = `${(value - control.min) / (control.max - control.min) * 100}%`;
    return <div className="ct-control" key={control.key}>
      <div className="ct-label-row"><label htmlFor={id}>{t.labels[control.key]}</label><output htmlFor={id}>{shown}</output></div>
      <input id={id} type="range" min={control.min} max={control.max} step={control.step} value={value}
        style={{ "--ct-progress": progress } as CSSProperties}
        aria-valuetext={shown} disabled={!settings.enabled}
        onChange={event => change(control.key, event.currentTarget.valueAsNumber)} />
    </div>;
  };
  const panel = <div className="ct-controls" lang={lang} translate="no">
    <div className="ct-toolbar">
      <label className="ct-enable">
        <input type="checkbox" checked={settings.enabled} onChange={event => current.update({ enabled: event.target.checked })} />
        {t.enable}
      </label>
      <select className="ct-language" aria-label={t.language} title={t.language} value={settings.language}
        onChange={event => {
          const value = event.currentTarget.value;
          if (value === "auto" || value === "ru" || value === "en") current.update({ language: value });
        }}>
        <option value="auto">{t.auto} · {lang.toUpperCase()}</option>
        <option value="en" lang="en">English</option>
        <option value="ru" lang="ru">Русский</option>
      </select>
    </div>
    <div className="ct-sliders" aria-disabled={!settings.enabled}>
      {controls.filter(control => control.group === "main").map(renderSlider)}
    </div>
    <details className="ct-advanced">
      <summary>{t.advanced}</summary>
      <div className="ct-sliders" aria-disabled={!settings.enabled}>{controls.filter(control => control.group === "advanced").map(renderSlider)}</div>
    </details>
    {error && <p className="ct-error" role="alert">{t[error]}</p>}
    <section className="ct-presets" aria-label={t.presetsTitle}>
      <div className="ct-presets-heading"><span>{t.presetsTitle}</span><span className="ct-preset-status">{!settings.enabled ? t.off : activePreset ? t.presets[activePreset.id].name : t.custom}</span></div>
      <div className="ct-preset-grid">
        {presets.map(preset => {
          const { name, description } = t.presets[preset.id];
          return <button key={preset.id} type="button" className="ct-preset"
            aria-label={name} title={description} aria-pressed={activePreset?.id === preset.id}
            aria-describedby={`${prefix}-${preset.id}-description`}
            onClick={() => current.update(preset.settings)}>
            <span className="ct-preset-sample" aria-hidden="true" style={{ fontSize: preset.settings.chatSize }}>Aa</span>
            <span className="ct-preset-name">{name}</span>
            <span className="ct-preset-description" id={`${prefix}-${preset.id}-description`}>{description}</span>
          </button>;
        })}
      </div>
    </section>
    <div className="ct-bottom">
      <span className="ct-hint">{error ? t.temporary : t.saved}</span>
      <button type="button" className="ct-button" onClick={() => current.reset()}>{t.reset}</button>
    </div>
  </div>;
  if (dismiss) return <section className="ct-popover" lang={lang} translate="no" aria-label={t.title}>
    <div className="ct-heading"><strong>{t.title}</strong><button type="button" className="ct-close" aria-label={t.close} onClick={dismiss}>×</button></div>
    {panel}
  </section>;
  if (inSettings) return <div lang={lang} translate="no">
    <SettingsList title={t.title} description={t.description}><div role="listitem">{panel}</div></SettingsList>
  </div>;
  return panel;
}

function FooterControls({ dismiss }: { dismiss: () => void }) {
  return <Controls dismiss={dismiss} />;
}

function SizesPage() {
  return <div className="ct-page"><div className="ct-page-inner"><Controls /></div></div>;
}

function SettingsControls() {
  return <Controls inSettings />;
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
  // BB registers these host labels once, before the user can switch languages.
  const title = `${messages.en.title} · ${messages.ru.title}`;
  app.experimental_sidebarFooter.register({ id: "text-sizes", kind: "disclosure", label: title, icon: "SlidersHorizontal", component: FooterControls });
  app.slots.settingsSection({ id: "sizes", component: SettingsControls });
  app.slots.navPanel({ id: "sizes", path: "sizes", title, icon: "SlidersHorizontal", experimental_hideFromNavigation: true, component: SizesPage });
});
