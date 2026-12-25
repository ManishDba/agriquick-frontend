// Thermal printer ka kaagaz: har device (counter) par yaad (localStorage).
// useSyncExternalStore ke saath: server par hamesha default.
const KEY = "aq-thermal-paper";
const listeners = new Set();

/** width = roll, printable = jitne hisse par printer sach mein chhaapta hai (mm), font = px */
export const THERMAL_PAPERS = {
  80: { width: 80, printable: 72, font: 12.5 },
  58: { width: 58, printable: 48, font: 11 },
};
export const DEFAULT_PAPER = "80";

const read = () => {
  try {
    const value = localStorage.getItem(KEY);
    return THERMAL_PAPERS[value] ? value : DEFAULT_PAPER;
  } catch {
    return DEFAULT_PAPER;
  }
};

export const thermalPaperStore = {
  getSnapshot: read,
  getServerSnapshot: () => DEFAULT_PAPER,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  set(value) {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      /* private mode */
    }
    listeners.forEach((l) => l());
  },
};
