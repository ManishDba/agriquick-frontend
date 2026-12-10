import { ProtectedRoute } from "@/modules/auth";
import { RolesManager } from "@/modules/access";

export const metadata = { title: "Roles | AgriQuick" };

// Page sirf "role.manage" wale ko (backend bhi har API par yahi jaanchta hai)
export default function RolesPage() {
  return (
    <ProtectedRoute permission="role.manage">
      <RolesManager />
    </ProtectedRoute>
  );
}