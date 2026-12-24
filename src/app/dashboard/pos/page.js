import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { PosPage } from "@/modules/pos";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Quick billing | AgriQuick" };

// ?shopId= (platform admin) URL se aata hai (useSearchParams) -> Suspense zaroori
export default function Page() {
  return (
    <ProtectedRoute permission="order.manage">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <PosPage />
      </Suspense>
    </ProtectedRoute>
  );
}
