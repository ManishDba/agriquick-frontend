// Payment history + reminders ke options. Backend bhi yahi rakhta hai
// (agriquick-backend/src/modules/collections/config/collections.options.js) - dono saath badlo.
export const HISTORY_STATUSES = ["PAID", "PENDING", "FAILED", "REFUNDED", "REVERSED"];
export const HISTORY_SOURCES = ["order", "khata"];
export const HISTORY_METHODS = ["CASH", "UPI", "CARD", "ONLINE", "BANK_TRANSFER", "UDHAAR", "OTHER"];
export const CHANNELS = ["whatsapp", "sms", "email"];
export const REMINDER_STATUSES = ["QUEUED", "SENT", "DELIVERED", "FAILED"];
export const LANGUAGES = ["hi", "en"];

export const STATUS_TONE = { PAID: "success", PENDING: "warning", FAILED: "danger", REFUNDED: "neutral", REVERSED: "neutral" };
export const REMINDER_TONE = { QUEUED: "warning", SENT: "info", DELIVERED: "success", FAILED: "danger" };
export const CHANNEL_ICON = { whatsapp: "whatsapp", sms: "smartphone", email: "mail" };
