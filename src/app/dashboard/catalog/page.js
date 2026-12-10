import { ProtectedRoute } from "@/modules/auth";
import { CatalogPage } from "@/modules/cart";

export const metadata = { title: "Shop | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="cart.manage">
      <CatalogPage />
    </ProtectedRoute>
  );
}
