// Khata ke options. Backend bhi yahi rakhta hai
// (agriquick-backend/src/modules/khata/config/khata.options.js) - dono saath badlo.
export const KHATA_PAYMENT_METHODS = ["CASH", "UPI", "CARD", "BANK_TRANSFER", "OTHER"];
export const REFERENCE_REQUIRED = ["UPI", "CARD", "BANK_TRANSFER"];
export const BALANCE_FILTERS = ["due", "overdue", "advance", "clear"];
export const ACCOUNT_SORTS = ["balance_desc", "overdue_desc", "name_asc", "recent"];
export const LIMITS = { creditDays: 365 };

// Khate ki haalat -> badge
export const BALANCE_TONE = { clear: "success", due: "warning", overdue: "danger", advance: "info" };
