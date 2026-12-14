import { ProtectedRoute } from "@/modules/auth";
import { NotificationSettings } from "@/modules/notifications";

export const metadata = { title: "Notification settings | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute>
      <NotificationSettings />
    </ProtectedRoute>
  );
}
