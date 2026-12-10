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

export const dashboardFor = (user) => ROLE_DASHBOARDS[user?.role?.key] || DEFAULT_DASHBOARD;

// Ek dashboard path kin roles ke liye hai (config se, pages mein hardcode nahi)
export const rolesForDashboard = (path) =>
  Object.entries(ROLE_DASHBOARDS)
    .filter(([, p]) => p === path)
    .map(([role]) => role);
