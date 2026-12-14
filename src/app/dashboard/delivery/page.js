import { RoleDashboard } from "@/modules/auth";
import { Dashboard } from "@/modules/dashboard";

export const metadata = { title: "Delivery | AgriQuick" };

export default function DeliveryDashboard() {
  return (
    <RoleDashboard
      path="/dashboard/delivery"
      titleKey="auth.dashboard.delivery.title"
      descriptionKey="auth.dashboard.delivery.description"
    >
      <Dashboard />
    </RoleDashboard>
  );
}
