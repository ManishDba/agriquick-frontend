import { ProtectedRoute } from "@/modules/auth";
import { CheckoutPage } from "@/modules/orders";

export const metadata = { title: "Checkout | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="order.create">
      <CheckoutPage />
    </ProtectedRoute>
  );
}
