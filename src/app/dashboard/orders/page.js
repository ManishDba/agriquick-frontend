import { ProtectedRoute } from "@/modules/auth";
import { OrdersManager } from "@/modules/orders";

export const metadata = { title: "Orders | AgriQuick" };

// Shop/platform: order.manage; customer: order.create (apne orders)
export default function Page() {
  return (
    <ProtectedRoute anyPermission={["order.manage", "order.create"]}>
      <OrdersManager />
    </ProtectedRoute>
  );
}
