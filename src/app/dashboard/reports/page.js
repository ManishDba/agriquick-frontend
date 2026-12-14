import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ReportsPage } from "@/modules/reports";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Reports | AgriQuick" };

// report.view (super admin sab shops, shop admin apni). ?tab= -> Suspense (cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="report.view">
      <Suspense fallback={<SkeletonRows rows={8} />}>
        <ReportsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
