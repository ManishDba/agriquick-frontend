import { RoleDashboard } from "@/modules/auth";

export const metadata = { title: "Shop | AgriQuick" };

export default function ShopDashboard() {
  return (
    <RoleDashboard
      path="/dashboard/shop"
      titleKey="auth.dashboard.shop.title"
      descriptionKey="auth.dashboard.shop.description"
    />
  );
}
