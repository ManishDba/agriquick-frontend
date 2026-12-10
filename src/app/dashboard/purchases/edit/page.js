import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { PurchaseEditPage } from "@/modules/purchases";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Edit purchase | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="purchase.manage">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <PurchaseEditPage />
      </Suspense>
    </ProtectedRoute>
  );
}
