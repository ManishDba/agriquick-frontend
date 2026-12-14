// Invoice ke options. Backend bhi yahi rakhta hai
// (agriquick-backend/src/modules/invoices/config/invoice.options.js) - dono saath badlo.
export const INVOICE_STATUSES = ["ISSUED", "CANCELLED"];
export const SUPPLY_TYPES = ["intra", "inter"];
export const STATUS_TONE = { ISSUED: "success", CANCELLED: "neutral" };
// Invoice ban sakta hai (order ke in status par; CONFIRMED par apne aap)
export const INVOICE_ORDER_STATUSES = ["CONFIRMED", "PROCESSING", "READY", "OUT_FOR_DELIVERY", "DELIVERED"];
