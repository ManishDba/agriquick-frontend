import { ProtectedRoute } from "@/modules/auth";
import { NotificationCenter } from "@/modules/notifications";

export const metadata = { title: "Notifications | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute>
      <NotificationCenter />
    </ProtectedRoute>
  );
}
