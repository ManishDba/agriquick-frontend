import { ProtectedRoute } from "@/modules/auth";
import { AssignmentBoard } from "@/modules/delivery";

export const metadata = { title: "Assignments | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute permission="delivery.assign">
      <AssignmentBoard />
    </ProtectedRoute>
  );
}
