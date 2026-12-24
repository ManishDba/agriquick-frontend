// Maal wapsi ke options. Backend bhi yahi rakhta hai
// (agriquick-backend/src/modules/returns/config/return.options.js) - dono saath badlo.
export const SALES_REASONS = ["not_needed", "wrong_item", "damaged", "expired", "quality_issue", "other"];
export const PURCHASE_REASONS = ["damaged", "expired", "wrong_item", "quality_issue", "excess", "other"];
export const CONDITIONS = ["sellable", "opened", "damaged", "expired"];
export const REFUND_STATUSES = ["PENDING", "SUCCESS", "FAILED", "NONE"];
export const REFUND_METHODS = ["CASH", "UPI", "BANK_TRANSFER", "CARD", "ONLINE"];

export const REFUND_TONE = { NONE: "neutral", PENDING: "warning", SUCCESS: "success", FAILED: "danger" };
export const STOCK_TONE = { RESTOCKED: "success", NOT_SELLABLE: "neutral", EXPIRED: "danger", PRODUCT_REMOVED: "neutral" };

// ---------- form ka andaaza (pakka hisaab backend karta hai; farak ho to RETURN_CHANGED) ----------
const money = (v) => Math.round(v * 100) / 100;

/** picks: [{ line: { id, quantity, total, returnedQuantity, returnedAmount }, quantity }] -> kul rakam (backend shareOf jaisa) */
export const returnTotal = (picks) => {
  const done = new Map();
  let total = 0;
  for (const { line, quantity } of picks) {
    const before = done.get(line.id) || { quantity: line.returnedQuantity, amount: line.returnedAmount };
    const upto = Math.min(1, (before.quantity + quantity) / line.quantity);
    const amount = Math.max(0, money(money(line.total * upto) - before.amount));
    done.set(line.id, { quantity: before.quantity + quantity, amount: money(before.amount + amount) });
    total = money(total + amount);
  }
  return total;
};

/** Kitna baaki se ghatega, kitna khate mein, kitna paisa wapas */
export const settlementFor = (total, t) => {
  const refund = Math.min(total, Math.max(0, money(t.refundable - (t.grandTotal - t.returnTotal - total))));
  const khata = Math.min(refund, t.udhaar);
  return { refund, khata, cash: money(refund - khata), due: money(total - refund) };
};

export const newRequestId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);
