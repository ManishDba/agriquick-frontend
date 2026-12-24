// Backend ke audit.options jaisa
export const ACTIONS = ["CREATE", "UPDATE", "DELETE", "LOGIN", "LOGIN_FAILED", "LOGOUT", "PAYMENT", "ORDER", "STOCK"];
export const MODULES = ["access", "auth", "brands", "categories", "collections", "delivery", "inventory", "invoices", "khata", "notifications", "offers", "complaints", "platform", "orders", "payments", "products", "purchases", "reports", "returns", "reviews", "shops", "suppliers", "theme"];
export const ACTION_TONE = { CREATE: "success", UPDATE: "info", DELETE: "danger", LOGIN: "neutral", LOGIN_FAILED: "warning", LOGOUT: "neutral", PAYMENT: "info", ORDER: "info", STOCK: "info" };
export const ACTION_ICON = { CREATE: "plus", UPDATE: "edit", DELETE: "trash", LOGIN: "key", LOGIN_FAILED: "alert", LOGOUT: "logout", PAYMENT: "wallet", ORDER: "cart", STOCK: "warehouse" };

export const auditHref = { list: "/dashboard/audit", details: (id) => `/dashboard/audit/details?id=${id}` };

// Settings page par (sidebar mein nahi)
export const auditSettings = [{ href: "/dashboard/audit", labelKey: "audit.title", icon: "history", permission: "audit.view" }];
