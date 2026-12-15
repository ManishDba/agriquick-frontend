import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { OtpSettingsPage } from "@/modules/admin";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Login OTP settings | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute roles={["SUPER_ADMIN"]}>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <OtpSettingsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
