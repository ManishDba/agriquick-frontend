import { ProtectedRoute } from "@/modules/auth";
import { ProductsManager } from "@/modules/products";

export const metadata = { title: "Products | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute anyPermission={["product.create", "product.update"]}>
      <ProductsManager />
    </ProtectedRoute>
  );
}
