// Auth module ka public "darwaza". Baaki app sirf yahan se import kare.
export { default as AuthProvider, useAuth } from "./context/AuthProvider";
export { default as LoginFlow } from "./components/LoginFlow";
export { default as ProtectedRoute } from "./components/ProtectedRoute";
export { default as Can } from "./components/Can";
export { default as UserMenu } from "./components/UserMenu";
export { default as DashboardUserMenu } from "./components/DashboardUserMenu";
export { default as Spinner } from "./components/Spinner";
export { default as AccountSummary } from "./components/AccountSummary";
export { default as RoleDashboard } from "./components/RoleDashboard";
export { default as AccountDetails } from "./components/AccountDetails";
export { default as DashboardRedirect } from "./components/DashboardRedirect";
export { ROLE_DASHBOARDS, dashboardFor, homeFor, SHOP_HOME, rolesForDashboard, LOGIN_PATH, safeNextPath } from "./config/roleRoutes";
