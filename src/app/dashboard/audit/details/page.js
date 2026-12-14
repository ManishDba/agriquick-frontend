import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { AuditDetailsPage } from "@/modules/audit";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Activity log | AgriQuick" };

// ?id= -> Suspense (cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="audit.view">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <AuditDetailsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
