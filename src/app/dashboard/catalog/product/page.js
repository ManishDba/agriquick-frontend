import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ProductPage } from "@/modules/cart";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Product | AgriQuick" };

// Customer ka product page (?id=&shop=) -> Suspense (cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="cart.manage" allowGuest>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ProductPage />
      </Suspense>
    </ProtectedRoute>
  );
}
