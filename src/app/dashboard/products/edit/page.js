import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ProductEditPage } from "@/modules/products";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Edit product | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="product.update">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ProductEditPage />
      </Suspense>
    </ProtectedRoute>
  );
}
