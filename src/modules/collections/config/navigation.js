// Payment history (payment.view) + dues & reminders (khata.view). Customer: "Mere payments" / "Mere baaki".
export const collectionsNavigation = [
  { href: "/dashboard/collections", labelKey: "collections.nav.history", labelKeyByScope: { self: "collections.nav.historyMine" }, icon: "history", permission: "payment.view", exact: true },
  { href: "/dashboard/collections/dues", labelKey: "collections.nav.dues", labelKeyByScope: { self: "collections.nav.duesMine" }, icon: "bell", permission: "khata.view" },
];

export const collectionsHref = { history: "/dashboard/collections", dues: "/dashboard/collections/dues" };
