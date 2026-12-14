import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { PartnerDetailsPage } from "@/modules/delivery";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Delivery partner | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="delivery.manage">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <PartnerDetailsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
