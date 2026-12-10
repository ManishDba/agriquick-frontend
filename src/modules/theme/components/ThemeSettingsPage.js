"use client";

import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import ThemeSettings, { BackToShop } from "./ThemeSettings";

// /dashboard/settings/theme           -> platform admin: global theme; shop admin: apni shop
// /dashboard/settings/theme?shopId=5  -> platform admin: us shop ki theme
// (useSearchParams: page Suspense mein rakhta hai)
export default function ThemeSettingsPage() {
  const { t } = useI18n();
  const { user, can } = useAuth();
  const params = useSearchParams();

  const isPlatform = user.role.scope === "platform";
  const requested = Number(params.get("shopId"));
  const shopId = isPlatform ? (Number.isInteger(requested) && requested > 0 ? requested : null) : user.shopId;
  const target = shopId ? { shopId } : "platform";

  const allowed = target === "platform" ? isPlatform && can("theme.platform.manage") : can("theme.shop.manage");
  if (!allowed || (!isPlatform && !shopId)) {
    return <EmptyState icon="lock" title={t("errors.PERMISSION_DENIED")} />;
  }

  return (
    <div className="space-y-4">
      {isPlatform && shopId && <BackToShop shopId={shopId} />}
      <ThemeSettings target={target} />
    </div>
  );
}
