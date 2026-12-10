// Light / Dark / System preference ka chhota store (localStorage + system setting).
// useSyncExternalStore ke saath use hota hai, taaki server/client mismatch na ho.
//   user ki apni pasand (aq-theme-mode)  >  admin ka default mode (aq-theme-default-mode)  >  "system"

export const MODE_STORAGE_KEY = "aq-theme-mode";
export const DEFAULT_MODE_KEY = "aq-theme-default-mode";
// Pichhli baar ki theme ke CSS variables: agli baar page paint se PEHLE lag jaate hain (rang ka flash nahi)
export const THEME_CACHE_KEY = "aq-theme-css";
const MODES = ["light", "dark", "system"];
const listeners = new Set();

const read = (key) => {
  try {
    const value = localStorage.getItem(key);
    return MODES.includes(value) ? value : null;
  } catch {
    return null;
  }
};

const write = (key, value) => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* private mode etc. */
  }
};

const notify = () => listeners.forEach((l) => l());

export const modeStore = {
  getSnapshot: () => read(MODE_STORAGE_KEY) || read(DEFAULT_MODE_KEY) || "system",
  getServerSnapshot: () => "system",
  subscribe(listener) {
    listeners.add(listener);
    const onStorage = (e) => [MODE_STORAGE_KEY, DEFAULT_MODE_KEY].includes(e.key) && listener();
    window.addEventListener("storage", onStorage); // doosre tab mein badla
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
  /** User ki apni pasand */
  set(mode) {
    if (!MODES.includes(mode)) return;
    write(MODE_STORAGE_KEY, mode);
    notify();
  },
  /** Admin ka default (theme settings se). User ne khud chuna ho to wahi chalta hai. */
  setDefault(mode) {
    const next = MODES.includes(mode) ? mode : null;
    if (read(DEFAULT_MODE_KEY) === next) return;
    write(DEFAULT_MODE_KEY, next);
    notify();
  },
};

/** { light: {...vars}, dark: {...vars}, density } save karo (no-flash script ke liye) */
export const cacheThemeCss = (cache) => {
  try {
    localStorage.setItem(THEME_CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* jagah nahi / private mode */
  }
};

// System dark hai ya nahi
const DARK_QUERY = "(prefers-color-scheme: dark)";
export const systemDarkStore = {
  getSnapshot: () => window.matchMedia(DARK_QUERY).matches,
  getServerSnapshot: () => false,
  subscribe(listener) {
    const mq = window.matchMedia(DARK_QUERY);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  },
};

// Page paint hone se PEHLE chalne wali script (layout <head> mein): sahi mode + pichhli theme ke
// rang/font turant, taaki dark mode ya custom rang wale user ko pehle default rang ka flash na dikhe.
export const noFlashScript = `(function(){try{var s=localStorage,m=s.getItem("${MODE_STORAGE_KEY}")||s.getItem("${DEFAULT_MODE_KEY}");var d=m==="dark"||((!m||m==="system")&&window.matchMedia("${DARK_QUERY}").matches);var r=document.documentElement;r.dataset.theme=d?"dark":"light";var c=JSON.parse(s.getItem("${THEME_CACHE_KEY}")||"null");if(c){var v=c[d?"dark":"light"]||{};for(var k in v){if(k.indexOf("--aq-")===0)r.style.setProperty(k,v[k]);}if(c.density)r.dataset.density=c.density;}}catch(e){}})();`;
