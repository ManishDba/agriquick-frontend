import { ProtectedRoute } from "@/modules/auth";
import { AdminPanelPage } from "@/modules/admin";

export const metadata = { title: "Admin panel | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute roles={["SUPER_ADMIN"]}>
      <AdminPanelPage />
    </ProtectedRoute>
  );
}
