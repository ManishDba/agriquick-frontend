import { ProtectedRoute } from "@/modules/auth";
import { SettingsPage } from "@/modules/settings";

export const metadata = { title: "Settings | AgriQuick" };

// Har login user (card permission se dikhte hain)
export default function Page() {
  return (
    <ProtectedRoute>
      <SettingsPage />
    </ProtectedRoute>
  );
}
