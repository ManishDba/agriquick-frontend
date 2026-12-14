import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ActiveDeliveryPage } from "@/modules/delivery";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Delivery | AgriQuick" };

// Delivery partner ki chal rahi delivery. ?order= -> Suspense (cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="delivery.update">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ActiveDeliveryPage />
      </Suspense>
    </ProtectedRoute>
  );
}
