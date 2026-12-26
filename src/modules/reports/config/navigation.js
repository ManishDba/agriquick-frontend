// Kharche (expense.manage) aur reports (report.view): alag modules, alag switch. Shop admin apni shop, super admin sab.
export const expensesNavigation = [
  { href: "/dashboard/reports/expenses", labelKey: "reports.nav.expenses", icon: "wallet", permission: "expense.manage" },
];
export const reportsNavigation = [
  { href: "/dashboard/reports", labelKey: "reports.nav.reports", icon: "chart", permission: "report.view", exceptPaths: ["/dashboard/reports/expenses"] },
];

export const reportsHref = { reports: "/dashboard/reports", tab: (tab) => `/dashboard/reports?tab=${tab}`, expenses: "/dashboard/reports/expenses" };
