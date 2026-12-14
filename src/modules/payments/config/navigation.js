// Payments menu: payment.view (shop admin apni shop ke, customer "Mere payments", platform sab)
export const paymentsNavigation = [
  { href: "/dashboard/payments", labelKey: "payments.nav", labelKeyByScope: { self: "payments.navMine" }, icon: "wallet", permission: "payment.view" },
];

export const paymentHref = { list: "/dashboard/payments" };
