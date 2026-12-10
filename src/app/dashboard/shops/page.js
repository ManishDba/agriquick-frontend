import { ProtectedRoute } from "@/modules/auth";
import { ShopsManager } from "@/modules/shops";

export const metadata = { title: "Shops | AgriQuick" };

// Platform admin: saari shops. Shop admin: apni shop (backend bhi yahi jaanchta hai)
export default function ShopsPage() {
  return (
    <ProtectedRoute permission="shop.view">
      <ShopsManager />
    </ProtectedRoute>
  );
}