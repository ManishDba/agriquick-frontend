// Camera ek second mein kai baar wahi barcode padhta hai. Gate tay karta hai kab "naya scan" ginna hai:
//   - do baar lagataar wahi code (galat padhai na gine)
//   - gin liya to tab tak dobara nahi jab tak barcode camera se hat na jaye (AWAY_MS)
// Dobara dikhao = ginti +1.
export const AWAY_MS = 1200;

export const createScanGate = () => {
  let candidate = null;
  let counted = null; // { code, seenAt }
  return (code, now) => {
    if (!code) return null;
    if (counted?.code === code && now - counted.seenAt < AWAY_MS) {
      counted.seenAt = now;
      return null;
    }
    if (candidate?.code !== code || now - candidate.at > AWAY_MS) {
      candidate = { code, at: now };
      return null;
    }
    candidate = null;
    counted = { code, seenAt: now };
    return code;
  };
};
