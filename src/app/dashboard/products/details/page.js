import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ProductDetailsPage } from "@/modules/products";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Product | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute anyPermission={["product.create", "product.update"]}>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ProductDetailsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
