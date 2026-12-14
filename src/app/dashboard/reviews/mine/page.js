import { ProtectedRoute } from "@/modules/auth";
import { MyReviewsPage } from "@/modules/reviews";

export const metadata = { title: "My reviews | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="review.create">
      <MyReviewsPage />
    </ProtectedRoute>
  );
}
