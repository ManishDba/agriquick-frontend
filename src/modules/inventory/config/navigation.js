// Inventory menu: inventory.view wale (shop admin apni shop; platform admin shop chun kar)
export const inventoryNavigation = [
  { href: "/dashboard/inventory", labelKey: "inventory.nav", icon: "warehouse", permission: "inventory.view", exceptPaths: ["/dashboard/inventory/batches"] },
  { href: "/dashboard/inventory/batches", labelKey: "inventory.batches.nav", icon: "calendar", permission: "inventory.view" },
];

export const inventoryHref = {
  stock: (shopId) => `/dashboard/inventory${shopId ? `?shopId=${shopId}` : ""}`,
  batches: ({ shopId, variantId, status } = {}) => {
    const q = new URLSearchParams();
    if (shopId) q.set("shopId", shopId);
    if (variantId) q.set("variantId", variantId);
    if (status) q.set("status", status);
    const text = q.toString();
    return `/dashboard/inventory/batches${text ? `?${text}` : ""}`;
  },
  history: ({ shopId, variantId } = {}) => {
    const q = new URLSearchParams();
    if (shopId) q.set("shopId", shopId);
    if (variantId) q.set("variantId", variantId);
    const text = q.toString();
    return `/dashboard/inventory/history${text ? `?${text}` : ""}`;
  },
};