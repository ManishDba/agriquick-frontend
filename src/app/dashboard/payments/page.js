import { ProtectedRoute } from "@/modules/auth";
import { PaymentsManager } from "@/modules/payments";

export const metadata = { title: "Payments | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="payment.view">
      <PaymentsManager />
    </ProtectedRoute>
  );
}
