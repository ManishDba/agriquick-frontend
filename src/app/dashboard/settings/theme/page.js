import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { ThemeSettingsPage } from "@/modules/theme";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Theme settings | AgriQuick" };

// Platform admin: global theme (ya ?shopId= kisi shop ki). Shop admin: apni shop.
// ?shopId URL se (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function ThemeSettingsRoute() {
  return (
    <ProtectedRoute anyPermission={["theme.platform.manage", "theme.shop.manage"]}>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <ThemeSettingsPage />
      </Suspense>
    </ProtectedRoute>
  );
}