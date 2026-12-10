import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ShopDetailsPage } from "@/modules/shops";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Shop details | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function ShopDetailsRoute() {
  return (
    <ProtectedRoute permission="shop.view">
      <Suspense fallback={<SkeletonRows rows={5} />}>
        <ShopDetailsPage />
      </Suspense>
    </ProtectedRoute>
  );
}