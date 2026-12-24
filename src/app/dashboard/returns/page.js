import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ReturnsManager } from "@/modules/returns";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Returns | AgriQuick" };

// URL ke params (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="return.view">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ReturnsManager />
      </Suspense>
    </ProtectedRoute>
  );
}
