// Backend ke notification.options jaisa (shreniyan, raaste, outbox ki haalat)
export const CATEGORIES = ["security", "orders", "payments", "khata", "delivery", "general"];
export const CHANNELS = ["IN_APP", "EMAIL", "SMS", "WHATSAPP"];
export const DELIVERY_STATUSES = ["QUEUED", "SENDING", "SENT", "DELIVERED", "FAILED"];

export const CATEGORY_ICON = { security: "shield", orders: "package", payments: "wallet", khata: "book", delivery: "truck", general: "bell" };
export const CHANNEL_ICON = { IN_APP: "bell", EMAIL: "mail", SMS: "smartphone", WHATSAPP: "whatsapp" };
export const DELIVERY_TONE = { QUEUED: "warning", SENDING: "info", SENT: "info", DELIVERED: "success", FAILED: "danger" };
