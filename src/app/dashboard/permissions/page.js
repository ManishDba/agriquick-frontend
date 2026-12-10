import { ProtectedRoute } from "@/modules/auth";
import { PermissionsManager } from "@/modules/access";

export const metadata = { title: "Permissions | AgriQuick" };

// Page sirf "role.manage" wale ko (backend bhi har API par yahi jaanchta hai)
export default function PermissionsPage() {
  return (
    <ProtectedRoute permission="role.manage">
      <PermissionsManager />
    </ProtectedRoute>
  );
}