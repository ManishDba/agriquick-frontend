import { ProtectedRoute } from "@/modules/auth";
import { InvoicesManager } from "@/modules/invoices";

export const metadata = { title: "Invoices | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="invoice.view">
      <InvoicesManager />
    </ProtectedRoute>
  );
}
