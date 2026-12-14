import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { OrderTrackingPage } from "@/modules/delivery";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Track order | AgriQuick" };

// Customer (apna order), shop (delivery.assign). ?id= -> Suspense (cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute anyPermission={["order.create", "delivery.assign"]}>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <OrderTrackingPage />
      </Suspense>
    </ProtectedRoute>
  );
}
