import { ProtectedRoute } from "@/modules/auth";
import { SuppliersManager } from "@/modules/suppliers";

export const metadata = { title: "Suppliers | AgriQuick" };

// Platform admin: sab shops ke. Shop admin: apni shop ke (backend bhi yahi jaanchta hai)
export default function SuppliersPage() {
  return (
    <ProtectedRoute permission="supplier.manage">
      <SuppliersManager />
    </ProtectedRoute>
  );
}