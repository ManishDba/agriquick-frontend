// Notification center (har login user), outbox (notification.manage), templates (super admin: platform)
export const notificationsNavigation = [
  { href: "/dashboard/notifications", labelKey: "notifications.nav.center", icon: "bell", exact: true },
  { href: "/dashboard/notifications/outbox", labelKey: "notifications.nav.outbox", icon: "send", permission: "notification.manage" },
  { href: "/dashboard/notifications/templates", labelKey: "notifications.nav.templates", icon: "fileText", permission: "notification.manage", scopes: ["platform"] },
];

export const notificationsHref = {
  center: "/dashboard/notifications",
  settings: "/dashboard/notifications/settings",
  outbox: "/dashboard/notifications/outbox",
  templates: "/dashboard/notifications/templates",
};

/** Kin roles ko notification settings nahi chahiye (delivery partner: sirf kaam ki suchna, chunne ko kuch nahi) */
export const NOTIFICATION_SETTINGS_HIDDEN_ROLES = ["DELIVERY_PARTNER"];
