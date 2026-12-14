import { ProtectedRoute } from "@/modules/auth";
import { OutboxPage } from "@/modules/notifications";

export const metadata = { title: "Message log | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="notification.manage">
      <OutboxPage />
    </ProtectedRoute>
  );
}
