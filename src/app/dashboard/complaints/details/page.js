import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ComplaintDetailsPage } from "@/modules/complaints";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Complaint | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute anyPermission={["complaint.create", "complaint.manage"]}>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ComplaintDetailsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
