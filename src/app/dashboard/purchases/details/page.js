import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { PurchaseDetailsPage } from "@/modules/purchases";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Purchase order | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="purchase.view">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <PurchaseDetailsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
