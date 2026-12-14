import { ProtectedRoute } from "@/modules/auth";
import { ComplaintsPage } from "@/modules/complaints";

export const metadata = { title: "Complaints | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute anyPermission={["complaint.create", "complaint.manage"]}>
      <ComplaintsPage />
    </ProtectedRoute>
  );
}
