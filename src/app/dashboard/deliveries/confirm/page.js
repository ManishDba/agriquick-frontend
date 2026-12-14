import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ConfirmDeliveryPage } from "@/modules/delivery";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Confirm delivery | AgriQuick" };

// Delivery partner: OTP + receiver + photo / signature ke saath "pahuncha". ?order= -> Suspense (cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="delivery.update">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ConfirmDeliveryPage />
      </Suspense>
    </ProtectedRoute>
  );
}
