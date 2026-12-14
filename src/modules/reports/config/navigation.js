// Reports (report.view: shop admin apni shop, super admin sab). Kharche (expense.manage) sidebar mein alag nahi:
// Reports page ke upar button se (sidebar chhota).
export const reportsNavigation = [
  { href: "/dashboard/reports", labelKey: "reports.nav.reports", icon: "chart", permission: "report.view", activePaths: ["/dashboard/reports/expenses"] },
];

export const reportsHref = { reports: "/dashboard/reports", tab: (tab) => `/dashboard/reports?tab=${tab}`, expenses: "/dashboard/reports/expenses" };
