import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { CatalogPage } from "@/modules/cart";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Shop | AgriQuick" };

// ?q= / ?category= (home page se) -> useSearchParams -> Suspense (cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="cart.manage" allowGuest>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <CatalogPage />
      </Suspense>
    </ProtectedRoute>
  );
}
