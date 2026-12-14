// Invoices menu: invoice.view (shop admin apni shop ke, customer "Mere bill", platform sab)
export const invoicesNavigation = [
  { href: "/dashboard/invoices", labelKey: "invoices.nav", labelKeyByScope: { self: "invoices.navMine" }, icon: "fileText", permission: "invoice.view" },
];

export const invoiceHref = {
  list: "/dashboard/invoices",
  details: (id) => `/dashboard/invoices/details?id=${id}`,
};
