"use client";

import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import ShopDetails from "./ShopDetails";

// /dashboard/shops/details?id=5  (URL ki id: useSearchParams, isliye page Suspense mein rakhta hai)
// Shop admin ko hamesha apni hi shop (URL kuch bhi ho; backend bhi doosri shop 404 deta hai)
export default function ShopDetailsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const params = useSearchParams();
  const isPlatform = user.role.scope === "platform";
  const id = isPlatform ? Number(params.get("id")) : user.shopId;

  if (!Number.isInteger(id) || id < 1) {
    return <EmptyState icon="store" title={t("errors.SHOP_NOT_FOUND")} />;
  }
  return <ShopDetails key={id} shopId={id} showBack={isPlatform} />;
}
