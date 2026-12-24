import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ReturnFormPage } from "@/modules/returns";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "New return | AgriQuick" };

// URL ke params (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="return.manage">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ReturnFormPage />
      </Suspense>
    </ProtectedRoute>
  );
}
