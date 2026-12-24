// Returns menu: return.view wale (shop admin apni shop; super admin sab)
export const returnsNavigation = [{ href: "/dashboard/returns", labelKey: "returns.nav", icon: "undo", permission: "return.view" }];

export const returnHref = {
  list: (type) => `/dashboard/returns${type === "purchases" ? "?type=purchases" : ""}`,
  /** from: { invoiceId } | { orderId } | { purchaseId } (pehle se chuna hua) */
  create: (type, from = {}) => `/dashboard/returns/new?${new URLSearchParams({ type, ...from })}`,
  details: (type, id) => `/dashboard/returns/details?type=${type}&id=${id}`,
};
