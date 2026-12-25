// Invoice ke options. Backend bhi yahi rakhta hai
// (agriquick-backend/src/modules/invoices/config/invoice.options.js) - dono saath badlo.
export const INVOICE_STATUSES = ["ISSUED", "CANCELLED"];
export const SUPPLY_TYPES = ["intra", "inter"];
export const STATUS_TONE = { ISSUED: "success", CANCELLED: "neutral" };
// "Sab PDF": filter ke saare bill ek file mein, ek baar mein itne tak (server par bojh / file ka size)
export const BULK_PDF_MAX = 300;
// Invoice ban sakta hai (order ke in status par; CONFIRMED par apne aap)
export const INVOICE_ORDER_STATUSES = ["CONFIRMED", "PROCESSING", "READY", "OUT_FOR_DELIVERY", "DELIVERED"];
