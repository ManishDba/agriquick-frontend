import { ProtectedRoute } from "@/modules/auth";
import { PurchasesManager } from "@/modules/purchases";

export const metadata = { title: "Purchases | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="purchase.view">
      <PurchasesManager />
    </ProtectedRoute>
  );
}
