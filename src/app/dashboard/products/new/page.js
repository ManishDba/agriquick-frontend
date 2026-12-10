import { ProtectedRoute } from "@/modules/auth";
import { ProductCreatePage } from "@/modules/products";

export const metadata = { title: "Add product | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="product.create">
      <ProductCreatePage />
    </ProtectedRoute>
  );
}
