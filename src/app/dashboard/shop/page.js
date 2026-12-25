import { RoleDashboard } from "@/modules/auth";
import { Dashboard } from "@/modules/dashboard";

export const metadata = { title: "Shop | AgriQuick" };

export default function ShopDashboard() {
  return (
    <RoleDashboard
      path="/dashboard/shop"
      titleKey="auth.dashboard.shop.title"
      descriptionKey="auth.dashboard.shop.description"
    >
      <Dashboard setupGuide />
    </RoleDashboard>
  );
}
