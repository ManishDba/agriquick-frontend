import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { StockManager } from "@/modules/inventory";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Stock | AgriQuick" };

// ?shopId= (platform admin) / ?variantId= URL se aate hain (useSearchParams) -> Suspense zaroori
export default function Page() {
  return (
    <ProtectedRoute permission="inventory.view">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <StockManager />
      </Suspense>
    </ProtectedRoute>
  );
}