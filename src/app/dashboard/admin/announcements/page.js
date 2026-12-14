import { ProtectedRoute } from "@/modules/auth";
import { AnnouncementsPage } from "@/modules/admin";

export const metadata = { title: "Announcements | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute roles={["SUPER_ADMIN"]}>
      <AnnouncementsPage />
    </ProtectedRoute>
  );
}
