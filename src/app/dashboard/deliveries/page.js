import { ProtectedRoute } from "@/modules/auth";
import { MyDeliveries } from "@/modules/delivery";

export const metadata = { title: "My deliveries | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="delivery.update">
      <MyDeliveries />
    </ProtectedRoute>
  );
}
