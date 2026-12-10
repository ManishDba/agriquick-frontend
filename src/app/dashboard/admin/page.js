import { RoleDashboard } from "@/modules/auth";

export const metadata = { title: "Admin | AgriQuick" };

export default function AdminDashboard() {
  return (
    <RoleDashboard
      path="/dashboard/admin"
      titleKey="auth.dashboard.admin.title"
      descriptionKey="auth.dashboard.admin.description"
    />
  );
}
