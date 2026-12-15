// Super Admin panel: saare admin kaam ek jagah (maujooda pages + naye). Sab SUPER_ADMIN ke liye.
export const adminHref = {
  panel: "/dashboard/admin/panel",
  platform: "/dashboard/admin/platform",
  announcements: "/dashboard/admin/announcements",
  otp: "/dashboard/admin/otp",
};

export const PANEL_GROUPS = [
  {
    key: "shops",
    items: [
      { href: "/dashboard/shops", key: "shops", icon: "store" },
      { href: "/dashboard/users?role=SHOP_ADMIN", key: "shopAdmins", icon: "user" },
      { href: "/dashboard/users", key: "users", icon: "users" },
      { href: "/dashboard/delivery-partners", key: "partners", icon: "truck", feature: "delivery" },
    ],
  },
  {
    key: "catalog",
    items: [
      { href: "/dashboard/categories", key: "categories", icon: "folderTree", feature: "categories" },
      { href: "/dashboard/brands", key: "brands", icon: "badgeCheck", feature: "brands" },
      { href: "/dashboard/products", key: "products", icon: "package", feature: "products" },
    ],
  },
  {
    key: "business",
    items: [
      { href: "/dashboard/orders", key: "orders", icon: "cart", feature: "orders" },
      { href: "/dashboard/reports", key: "reports", icon: "chart", feature: "reports" },
      { href: "/dashboard/collections", key: "payments", icon: "wallet", feature: "collections" },
      { href: "/dashboard/reviews", key: "reviews", icon: "star", feature: "reviews" },
    ],
  },
  {
    key: "engagement",
    items: [
      { href: "/dashboard/offers", key: "offers", icon: "star", feature: "offers" },
      { href: "/dashboard/complaints", key: "complaints", icon: "alert", feature: "complaints" },
      { href: "/dashboard/admin/announcements", key: "announcements", icon: "send" },
      { href: "/dashboard/notifications/templates", key: "templates", icon: "fileText", feature: "notifications" },
      { href: "/dashboard/notifications/outbox", key: "outbox", icon: "mail", feature: "notifications" },
    ],
  },
  {
    key: "platform",
    items: [
      { href: "/dashboard/admin/platform", key: "platform", icon: "settings" },
      { href: "/dashboard/admin/platform?tab=modules", key: "modules", icon: "power" },
      { href: "/dashboard/admin/platform?tab=plans", key: "plans", icon: "rupee" },
      { href: "/dashboard/admin/otp", key: "otp", icon: "key" },
      { href: "/dashboard/settings/theme", key: "theme", icon: "palette", feature: "theme" },
      { href: "/dashboard/roles", key: "roles", icon: "shield", feature: "access" },
      { href: "/dashboard/permissions", key: "permissions", icon: "key", feature: "access" },
      { href: "/dashboard/audit", key: "audit", icon: "history", feature: "audit" },
    ],
  },
];

// Sidebar: super admin ko ek "Admin panel"
export const adminNavigation = [{ href: adminHref.panel, labelKey: "admin.nav", icon: "shield", scopes: ["platform"], permission: "shop.manage", activePaths: ["/dashboard/admin/platform", "/dashboard/admin/announcements", "/dashboard/admin/otp", "/dashboard/offers", "/dashboard/complaints"] }];
