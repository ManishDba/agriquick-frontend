import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ManageReviewsPage } from "@/modules/reviews";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Reviews | AgriQuick" };

// Shop admin (review.reply) / super admin (review.moderate). ?product= -> Suspense (cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute anyPermission={["review.reply", "review.moderate"]}>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ManageReviewsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
