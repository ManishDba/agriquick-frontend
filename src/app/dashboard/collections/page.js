import { ProtectedRoute } from "@/modules/auth";
import { HistoryPage } from "@/modules/collections";

export const metadata = { title: "Payment history | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="payment.view">
      <HistoryPage />
    </ProtectedRoute>
  );
}
