"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { EmptyState, PageHeader } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { inventoryHref } from "../config/navigation";

/**
 * Kis shop ka stock: shop admin -> apni (""; backend khud leta hai);
 * platform admin -> URL ka ?shopId= (tabs badalne par bhi bana rahe).
 */
export function useInventoryShop() {
  const { user } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const isPlatform = user.role.scope === "platform";
  const shopId = isPlatform ? params.get("shopId") || "" : "";

  const setShopId = (next) => {
    const q = new URLSearchParams(params.toString());
    if (next) q.set("shopId", next);
    else q.delete("shopId");
    router.replace(`${pathname}${q.toString() ? `?${q}` : ""}`);
  };

  return { isPlatform, shopId, setShopId, ready: !isPlatform || Boolean(shopId) };
}

/** Heading + Stock/Batches/History tabs + (platform) shop chunna */
export default function InventoryHeader({ active, title, description, actions, shop }) {
  const { t } = useI18n();
  const tab = (key, href) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`rounded-theme px-3 py-1.5 text-sm font-semibold transition-colors ${
        active === key ? "bg-surface text-text shadow-card" : "text-muted hover:text-text"
      }`}
    >
      {t(`inventory.tabs.${key}`)}
    </Link>
  );

  return (
    <div className="space-y-4">
      <PageHeader title={title} description={description} actions={actions} />
      <div className="flex flex-wrap items-center gap-3">
        <nav className="inline-flex gap-1 rounded-theme bg-surface-muted p-1" aria-label={t("inventory.nav")}>
          {tab("stock", inventoryHref.stock(shop.shopId))}
          {tab("batches", inventoryHref.batches({ shopId: shop.shopId }))}
          {tab("history", inventoryHref.history({ shopId: shop.shopId }))}
        </nav>
        {shop.isPlatform && <ShopFilterSelect value={shop.shopId} onChange={shop.setShopId} />}
      </div>
    </div>
  );
}

/** Platform admin ne shop nahi chuni */
export function ChooseShop() {
  const { t } = useI18n();
  return (
    <div className="rounded-card border border-border bg-surface">
      <EmptyState icon="store" title={t("inventory.chooseShop")} message={t("inventory.chooseShopHint")} />
    </div>
  );
}
