import { ProtectedRoute } from "@/modules/auth";
import { PaymentAccountsPage } from "@/modules/payments";

export const metadata = { title: "Payment accounts | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="payment.manage">
      <PaymentAccountsPage />
    </ProtectedRoute>
  );
}
