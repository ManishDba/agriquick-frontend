import { RoleDashboard } from "@/modules/auth";
import { ThemeBanners } from "@/modules/theme";
import { Dashboard } from "@/modules/dashboard";
import { CustomerProfileCard } from "@/modules/orders";

export const metadata = { title: "Mera Account | AgriQuick" };

// Stitch (customer account): baayen profile card, daayen orders / dues widgets
export default function CustomerDashboard() {
  return (
    <RoleDashboard
      path="/dashboard/customer"
      titleKey="auth.dashboard.customer.title"
      descriptionKey="auth.dashboard.customer.description"
    >
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <CustomerProfileCard className="lg:sticky lg:top-24" />
        <div className="min-w-0 space-y-6">
          {/* Shop / platform ke chalu banners (theme settings se) */}
          <ThemeBanners />
          <Dashboard />
        </div>
      </div>
    </RoleDashboard>
  );
}
