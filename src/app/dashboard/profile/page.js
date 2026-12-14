import { ProtectedRoute } from "@/modules/auth";
import { ProfilePage } from "@/modules/account";

export const metadata = { title: "My profile | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute>
      <ProfilePage />
    </ProtectedRoute>
  );
}
