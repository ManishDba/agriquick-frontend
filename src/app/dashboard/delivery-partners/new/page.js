import { ProtectedRoute } from "@/modules/auth";
import { PartnerCreatePage } from "@/modules/delivery";

export const metadata = { title: "Add delivery partner | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="delivery.manage">
      <PartnerCreatePage />
    </ProtectedRoute>
  );
}
