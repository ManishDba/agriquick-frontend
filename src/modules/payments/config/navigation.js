// Payments menu: payment.view (shop admin apni shop ke, customer "Mere payments", platform sab)
export const paymentsNavigation = [{ href: "/dashboard/payments", labelKey: "payments.nav", labelKeyByScope: { self: "payments.navMine" }, icon: "wallet", permission: "payment.view", customerKey: "collections" }];

export const paymentHref = { list: "/dashboard/payments", accounts: "/dashboard/payments/accounts" };

// Paisa lene ke khate + account-wise hisaab (shop staff / super admin)
export const paymentAccountsNavigation = [{ href: "/dashboard/payments/accounts", labelKey: "payments.accounts.nav", icon: "book", permission: "payment.manage", scopes: ["shop", "platform"] }];
