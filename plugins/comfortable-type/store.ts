import { decode, defaults, encode, normalize, type Preferences } from "./preferences";

type Snapshot = { settings: Preferences; error: string | null };
type StorageAdapter = {
  read(): string | null;
  write(value: string): void;
  listen(notify: (value: string | null) => void): () => void;
};

export function createPreferenceStore(adapter: StorageAdapter) {
  let initial: Preferences = { ...defaults };
  let initialError: string | null = null;
  try { initial = decode(adapter.read()); }
  catch { initialError = "Хранилище недоступно: настройки работают до закрытия окна."; }
  let snapshot: Snapshot = { settings: initial, error: initialError };
  const listeners = new Set<() => void>();
  let stop: (() => void) | null = null;
  const publish = (next: Snapshot) => {
    if (encode(snapshot.settings) === encode(next.settings) && snapshot.error === next.error) return;
    snapshot = next;
    for (const listener of [...listeners]) listener();
  };
  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1) {
        stop = adapter.listen(raw => publish({ settings: decode(raw), error: null }));
        try { publish({ settings: decode(adapter.read()), error: null }); } catch { /* Keep the last working values. */ }
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) { stop?.(); stop = null; }
      };
    },
    update(patch: Partial<Preferences>) {
      const settings = normalize({ ...snapshot.settings, ...patch });
      let error: string | null = null;
      try { adapter.write(encode(settings)); }
      catch { error = "Не удалось сохранить. Изменения действуют до закрытия окна."; }
      publish({ settings, error });
    },
    reset() { this.update(defaults); },
  };
}
