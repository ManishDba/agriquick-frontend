export const CATEGORIES = ["ORDER", "PAYMENT", "DELIVERY", "PRODUCT", "ACCOUNT", "OTHER"];
export const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];
export const STATUS_TONE = { OPEN: "warning", IN_PROGRESS: "info", RESOLVED: "success", CLOSED: "neutral" };
export const PRIORITY_TONE = { LOW: "neutral", MEDIUM: "info", HIGH: "danger" };

// Customer: "Madad / shikayat"; shop admin: "Shikayatein". Super admin: Admin panel se.
export const complaintsNavigation = [
  { href: "/dashboard/complaints", labelKey: "complaints.navMine", icon: "alert", permission: "complaint.create", scopes: ["self"] },
  { href: "/dashboard/complaints", labelKey: "complaints.nav", icon: "alert", permission: "complaint.manage", scopes: ["shop"] },
];
export const complaintsHref = { list: "/dashboard/complaints", details: (id) => `/dashboard/complaints/details?id=${id}` };
