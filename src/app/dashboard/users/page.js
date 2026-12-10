import { ProtectedRoute } from "@/modules/auth";
import { UsersManager } from "@/modules/access";

export const metadata = { title: "Users | AgriQuick" };

// Page sirf "user.view" wale ko (backend bhi har API par yahi jaanchta hai)
export default function UsersPage() {
  return (
    <ProtectedRoute permission="user.view">
      <UsersManager />
    </ProtectedRoute>
  );
}