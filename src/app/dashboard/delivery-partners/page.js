import { ProtectedRoute } from "@/modules/auth";
import { PartnersManager } from "@/modules/delivery";

export const metadata = { title: "Delivery partners | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="delivery.manage">
      <PartnersManager />
    </ProtectedRoute>
  );
}
