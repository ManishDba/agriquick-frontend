import { ProtectedRoute } from "@/modules/auth";
import { DeliveryHistory } from "@/modules/delivery";

export const metadata = { title: "Delivery history | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="delivery.update">
      <DeliveryHistory />
    </ProtectedRoute>
  );
}
