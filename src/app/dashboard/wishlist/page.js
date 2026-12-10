import { ProtectedRoute } from "@/modules/auth";
import { WishlistPage } from "@/modules/cart";

export const metadata = { title: "Wishlist | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="cart.manage">
      <WishlistPage />
    </ProtectedRoute>
  );
}
