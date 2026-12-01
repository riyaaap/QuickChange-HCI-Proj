import { useEffect, useState } from "react";

const PREFIX = "quickchange:v1:";

/**
 * useState that is saved to localStorage and kept in sync across tabs/windows
 * of the same browser (the `storage` event fires in every other tab).
 */
export function usePersistentState<T>(key: string, initial: T) {
  const fullKey = PREFIX + key;
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(fullKey);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(fullKey, JSON.stringify(value));
    } catch {
      /* storage full or disabled: keep working in memory */
    }
  }, [fullKey, value]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== fullKey || e.newValue === null) return;
      try {
        setValue(JSON.parse(e.newValue) as T);
      } catch {
        /* ignore malformed */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [fullKey]);

  return [value, setValue] as const;
}

export function clearSavedPlan() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}
