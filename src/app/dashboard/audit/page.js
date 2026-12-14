import { ProtectedRoute } from "@/modules/auth";
import { AuditLogPage } from "@/modules/audit";

export const metadata = { title: "Activity log | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="audit.view">
      <AuditLogPage />
    </ProtectedRoute>
  );
}
