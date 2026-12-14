import { ProtectedRoute } from "@/modules/auth";
import { TemplatesPage } from "@/modules/notifications";

export const metadata = { title: "Notification templates | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="notification.manage">
      <TemplatesPage />
    </ProtectedRoute>
  );
}
