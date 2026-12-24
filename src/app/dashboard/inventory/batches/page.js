import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { BatchManager } from "@/modules/inventory";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Batches & expiry | AgriQuick" };

// ?shopId= (platform admin) / ?variantId= / ?status= URL se aate hain (useSearchParams) -> Suspense zaroori
export default function Page() {
  return (
    <ProtectedRoute permission="inventory.view">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <BatchManager />
      </Suspense>
    </ProtectedRoute>
  );
}