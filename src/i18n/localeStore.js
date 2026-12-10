import { DEFAULT_LOCALE, LOCALE_CODES } from "./config";

// Chuni hui bhasha (localStorage). useSyncExternalStore ke saath use hota hai.
export const LOCALE_STORAGE_KEY = "aq-locale";
const listeners = new Set();

const read = () => {
  try {
    const value = localStorage.getItem(LOCALE_STORAGE_KEY);
    return LOCALE_CODES.includes(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
};

export const localeStore = {
  getSnapshot: read,
  getServerSnapshot: () => DEFAULT_LOCALE,
  subscribe(listener) {
    listeners.add(listener);
    const onStorage = (e) => e.key === LOCALE_STORAGE_KEY && listener();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
  set(locale) {
    if (!LOCALE_CODES.includes(locale)) return;
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      /* private mode etc. */
    }
    listeners.forEach((l) => l());
  },
};
