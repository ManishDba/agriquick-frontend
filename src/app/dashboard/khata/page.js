import { ProtectedRoute } from "@/modules/auth";
import { KhataDashboard } from "@/modules/khata";

export const metadata = { title: "Khata | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="khata.view">
      <KhataDashboard />
    </ProtectedRoute>
  );
}
