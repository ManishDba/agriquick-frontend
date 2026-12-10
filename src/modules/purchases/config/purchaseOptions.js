// Purchase ke options. Backend bhi yahi jaanchta hai
// (agriquick-backend/src/modules/purchases/config/purchase.options.js) - dono saath badlo.
export const PO_STATUSES = ["DRAFT", "ORDERED", "PARTIALLY_RECEIVED", "RECEIVED", "CANCELLED"];
export const PAYMENT_STATUSES = ["UNPAID", "PARTIALLY_PAID", "PAID"];
export const PAYMENT_METHODS = ["cash", "upi", "bank", "cheque", "other"];
export const LIMITS = { items: 100 };

export const STATUS_TONE = { DRAFT: "neutral", ORDERED: "info", PARTIALLY_RECEIVED: "warning", RECEIVED: "success", CANCELLED: "danger" };
export const PAYMENT_TONE = { UNPAID: "danger", PARTIALLY_PAID: "warning", PAID: "success" };

/**
 * Line ka hisaab (sirf dikhane ke liye; asli hisaab backend calcLine karta hai):
 * maatra x daam - discount = taxable; + GST = kul
 */
export const calcLine = ({ quantity, unitPrice, discount, gstRate }) => {
  const r = (v) => Math.round(v * 100) / 100;
  const num = (v) => Number(String(v ?? "").replace(/,/g, "")) || 0;
  const lineSubtotal = r(num(quantity) * num(unitPrice));
  const taxable = r(lineSubtotal - num(discount));
  const gst = r((taxable * num(gstRate)) / 100);
  return { lineSubtotal, discount: num(discount), taxable, gst, total: r(taxable + gst) };
};