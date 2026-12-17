// Staff sidebar chhota (sirf icons) ya poora - browser mein yaad (localStorage).
// useSyncExternalStore ke saath: server par hamesha poora (mismatch nahi).
const KEY = "aq-sidebar-collapsed";
const listeners = new Set();

const read = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export const sidebarStore = {
  getSnapshot: read,
  getServerSnapshot: () => false,
  subscribe(listener) {
    listeners.add(listener);
    const onStorage = (e) => e.key === KEY && listener(); // doosre tab mein badla
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
  toggle() {
    try {
      if (read()) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, "1");
    } catch {
      /* private mode */
    }
    listeners.forEach((l) => l());
  },
};
