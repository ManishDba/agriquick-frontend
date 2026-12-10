import DashboardShell from "@/components/dashboard/DashboardShell";

// Layout hamesha {children} render karta hai (Next.js instant-navigation rule).
// Login/role/permission check har page khud karta hai (RoleDashboard / ProtectedRoute).
export default function DashboardLayout({ children }) {
  return <DashboardShell>{children}</DashboardShell>;
}
