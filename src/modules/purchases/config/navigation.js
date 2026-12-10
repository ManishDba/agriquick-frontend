// Purchases menu: purchase.view wale (shop admin apni shop; platform admin sab / shop chun kar)
export const purchasesNavigation = [
  { href: "/dashboard/purchases", labelKey: "purchases.nav", icon: "cart", permission: "purchase.view" },
];

export const purchaseHref = {
  list: "/dashboard/purchases",
  create: "/dashboard/purchases/new",
  edit: (id) => `/dashboard/purchases/edit?id=${id}`,
  details: (id) => `/dashboard/purchases/details?id=${id}`,
};