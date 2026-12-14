import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { PlatformSettingsPage } from "@/modules/admin";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Platform settings | AgriQuick" };

export default function Page() {
  return (
    <ProtectedRoute roles={["SUPER_ADMIN"]}>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <PlatformSettingsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
