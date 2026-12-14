import { ProtectedRoute } from "@/modules/auth";
import { OffersPage } from "@/modules/offers";

export const metadata = { title: "Offers | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="offer.manage">
      <OffersPage />
    </ProtectedRoute>
  );
}
