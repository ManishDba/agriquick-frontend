import { ProtectedRoute } from "@/modules/auth";
import { CustomersPage } from "@/modules/customers";

export const metadata = { title: "Customers | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="report.view">
      <CustomersPage />
    </ProtectedRoute>
  );
}
