import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { KhataAccountPage } from "@/modules/khata";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Khata ledger | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="khata.view">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <KhataAccountPage />
      </Suspense>
    </ProtectedRoute>
  );
}
