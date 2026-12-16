import { ProtectedRoute } from "@/modules/auth";
import { ProductPhotosPage } from "@/modules/products";

export const metadata = { title: "Product photos | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="product.update">
      <ProductPhotosPage />
    </ProtectedRoute>
  );
}
