import { ProtectedRoute } from "@/modules/auth";
import { CartPage } from "@/modules/cart";

export const metadata = { title: "Cart | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="cart.manage" allowGuest>
      <CartPage />
    </ProtectedRoute>
  );
}
