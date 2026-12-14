import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { OrderDetailsPage } from "@/modules/orders";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Order | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute anyPermission={["order.manage", "order.create"]}>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <OrderDetailsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
