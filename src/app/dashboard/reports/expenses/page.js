import { ProtectedRoute } from "@/modules/auth";
import { ExpensesPage } from "@/modules/reports";

export const metadata = { title: "Expenses | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="expense.manage">
      <ExpensesPage />
    </ProtectedRoute>
  );
}
