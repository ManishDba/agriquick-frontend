// Payment ke options. Backend bhi yahi rakhta hai
// (agriquick-backend/src/modules/payments/config/payment.options.js) - dono saath badlo.
export const PAYMENT_METHODS = ["CASH", "UPI", "CARD", "ONLINE", "BANK_TRANSFER", "UDHAAR"];
export const MANUAL_METHODS = ["CASH", "UPI", "CARD", "BANK_TRANSFER", "UDHAAR"];
export const REFERENCE_REQUIRED = ["UPI", "CARD", "BANK_TRANSFER"];
export const RECORD_TYPES = ["payment", "refund"];
export const RECORD_STATUSES = ["PENDING", "SUCCESS", "FAILED"];

export const RECORD_TONE = { PENDING: "warning", SUCCESS: "success", FAILED: "danger" };
export const METHOD_ICON = { CASH: "wallet", UPI: "phone", CARD: "wallet", ONLINE: "globe", BANK_TRANSFER: "store", UDHAAR: "receipt" };
