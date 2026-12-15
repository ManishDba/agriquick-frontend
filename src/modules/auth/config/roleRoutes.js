// Login ke baad kaunsa role kis dashboard par jayega.
// Naya role aaye to bas yahan ek line jodo. Koi role yahan na ho to
// usko DEFAULT_DASHBOARD milta hai (wahan permissions ke hisaab se UI dikhta hai).

export const ROLE_DASHBOARDS = {
  SUPER_ADMIN: "/dashboard/admin",
  SHOP_ADMIN: "/dashboard/shop",
  CUSTOMER: "/dashboard/customer",
  DELIVERY_PARTNER: "/dashboard/delivery",
};

export const DEFAULT_DASHBOARD = "/dashboard";
export const LOGIN_PATH = "/login";

/** Login ke baad kahan: ?next= (sirf apni site ka raasta, "//" ya bahar ka link nahi) */
export const safeNextPath = (raw) => (typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/login") ? raw : null);

export const dashboardFor = (user) => ROLE_DASHBOARDS[user?.role?.key] || DEFAULT_DASHBOARD;

// App ka pehla page: guest aur customer (cart.manage) -> dukaan; staff (admin / super admin / partner) -> apna dashboard.
// Guest ko login page nahi - wo products dekhe, cart bhare; login sirf order (checkout) ke waqt.
export const SHOP_HOME = "/dashboard/catalog";
export const homeFor = (user, { shopEnabled = true } = {}) => {
  const shopper = !user || (user.permissions || []).includes("cart.manage");
  if (shopper && shopEnabled) return SHOP_HOME;
  return user ? dashboardFor(user) : LOGIN_PATH;
};

// Ek dashboard path kin roles ke liye hai (config se, pages mein hardcode nahi)
export const rolesForDashboard = (path) =>
  Object.entries(ROLE_DASHBOARDS)
    .filter(([, p]) => p === path)
    .map(([role]) => role);
