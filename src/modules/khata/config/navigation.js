// Khata menu: khata.view (shop admin apni shop ke, customer "Mera khata", platform sab)
export const khataNavigation = [
  { href: "/dashboard/khata", labelKey: "khata.nav", labelKeyByScope: { self: "khata.navMine" }, icon: "book", permission: "khata.view" },
];

export const khataHref = {
  list: "/dashboard/khata",
  account: (id) => `/dashboard/khata/account?id=${id}`,
};
