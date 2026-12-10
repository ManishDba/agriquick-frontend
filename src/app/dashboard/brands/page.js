import { ProtectedRoute } from "@/modules/auth";
import { BrandsManager } from "@/modules/brands";

export const metadata = { title: "Brands | AgriQuick" };

// Platform admin: global + sab shops. Shop admin: global padhe, apne badle (backend bhi yahi jaanchta hai)
export default function BrandsPage() {
  return (
    <ProtectedRoute permission="brand.manage">
      <BrandsManager />
    </ProtectedRoute>
  );
}