import { ProtectedRoute } from "@/modules/auth";
import { PurchaseCreatePage } from "@/modules/purchases";

export const metadata = { title: "New purchase | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="purchase.manage">
      <PurchaseCreatePage />
    </ProtectedRoute>
  );
}
