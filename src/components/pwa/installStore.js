// "App install karein" ki haalat (useSyncExternalStore ke saath):
//   "prompt"    -> Chrome / Edge / Samsung (Android, desktop): asli install dialog khul sakta hai
//   "ios"       -> iPhone / iPad Safari: install dialog nahi hota; Share -> "Add to Home Screen" batana
//   "installed" -> app ke andar khula hai (standalone) - kuch na dikhao
//   "none"      -> browser install nahi deta
// beforeinstallprompt React se pehle bhi aa sakta hai: layout ki chhoti script use window.__aqBip mein rakhti hai.
export const INSTALL_CAPTURE_SCRIPT = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__aqBip=e;window.dispatchEvent(new Event("aq-install-ready"));});`;

const DISMISS_KEY = "aq-install-dismissed";
const DISMISS_DAYS = 14;
const listeners = new Set();
let snapshot = "none";
let started = false;

const standalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const compute = () => {
  if (standalone()) return "installed";
  if (window.__aqBip) return "prompt";
  if (isIos()) return "ios";
  return "none";
};

const refresh = () => {
  const next = compute();
  if (next === snapshot) return;
  snapshot = next;
  listeners.forEach((l) => l());
};

const start = () => {
  if (started) return;
  started = true;
  snapshot = compute();
  window.addEventListener("aq-install-ready", refresh);
  window.addEventListener("appinstalled", () => {
    window.__aqBip = null;
    refresh();
  });
};

export const installStore = {
  getSnapshot: () => {
    start();
    return snapshot;
  },
  getServerSnapshot: () => "none",
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Asli install dialog -> "accepted" | "dismissed" */
  async install() {
    const prompt = window.__aqBip;
    if (!prompt) return "dismissed";
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    window.__aqBip = null; // ek event ek hi baar
    refresh();
    return outcome;
  },
};

// Banner "Abhi nahi" -> 14 din tak nahi (menu mein button hamesha)
export const bannerDismissed = () => {
  try {
    return Date.now() - Number(localStorage.getItem(DISMISS_KEY) || 0) < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
};
export const dismissBanner = () => {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* private mode */
  }
};
