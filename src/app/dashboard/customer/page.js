import { RoleDashboard } from "@/modules/auth";
import { ThemeBanners } from "@/modules/theme";
import { Dashboard } from "@/modules/dashboard";

export const metadata = { title: "Mera Account | AgriQuick" };

export default function CustomerDashboard() {
  return (
    <RoleDashboard
      path="/dashboard/customer"
      titleKey="auth.dashboard.customer.title"
      descriptionKey="auth.dashboard.customer.description"
    >
      {/* Shop / platform ke chalu banners (theme settings se) */}
      <ThemeBanners />
      <Dashboard />
    </RoleDashboard>
  );
}