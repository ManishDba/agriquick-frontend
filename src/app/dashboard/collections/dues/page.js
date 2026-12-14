import { ProtectedRoute } from "@/modules/auth";
import { DuesPage } from "@/modules/collections";

export const metadata = { title: "Dues & reminders | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="khata.view">
      <DuesPage />
    </ProtectedRoute>
  );
}
