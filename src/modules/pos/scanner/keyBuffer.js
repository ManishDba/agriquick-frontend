// USB / Bluetooth scanner = bahut tez keyboard: akshar 60ms se kam fark par, aakhir mein Enter (ya Tab).
// Insaan itna tez nahi likhta, isliye har key par samay dekh kar pehchaan.
export const MAX_GAP_MS = 60;
const MIN_LENGTH = 4;

/** Hindi keyboard par bhi scanner ke ank ank hi rahen */
const charOf = (e) => {
  if (/^[\x21-\x7e]$/.test(e.key)) return e.key;
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code || "");
  return digit ? digit[1] : null;
};

export const createKeyBuffer = () => {
  let text = "";
  let last = 0;
  return {
    /** Lautata hai { started } (naya silsila), { code } (poora scan) ya {} */
    push: (e, now) => {
      const gap = now - last;
      if (e.key === "Enter" || e.key === "Tab") {
        const code = text.length >= MIN_LENGTH && gap <= MAX_GAP_MS ? text : null;
        text = "";
        return code ? { code } : {};
      }
      if (e.key === "Shift") return {}; // bade akshar: scanner Shift bhi bhejta hai
      const char = e.ctrlKey || e.altKey || e.metaKey ? null : charOf(e);
      if (!char) {
        text = "";
        return {};
      }
      const started = !text || gap > MAX_GAP_MS;
      text = started ? char : text + char;
      last = now;
      return { started };
    },
  };
};
