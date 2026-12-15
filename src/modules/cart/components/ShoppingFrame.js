"use client";

import { EmptyState, ErrorBanner, PageHeader, SkeletonRows } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useShoppingShop } from "../hooks/useShoppingShop";
import ShopSwitcher from "./ShopSwitcher";

/**
 * Catalog / cart / wishlist ka dhancha: header + shop chunna + shop ki haalat (load, galti, koi shop nahi).
 * children(shopId) tabhi jab shop pakki ho. header=false: page apna heading khud banata hai (catalog).
 * Shop chunna sirf jab ek se zyada shops hon (ek hi dukaan ho to dhyan na bhatke).
 */
export default function ShoppingFrame({ title, description, actions, header = true, children }) {
  const { t } = useI18n();
  const { shopId, shop, shops, setShopId, isPending, error, refetch } = useShoppingShop();

  let body;
  if (isPending) body = <SkeletonRows rows={4} />;
  else if (error) body = <ErrorBanner error={error} onRetry={() => refetch()} />;
  else if (!shopId) body = <EmptyState icon="store" title={t("cart.shop.noneTitle")} message={t("cart.shop.noneMessage")} />;
  else
    body = (
      <>
        {shops.length > 1 && <ShopSwitcher shop={shop} shops={shops} onChange={setShopId} />}
        {children(shopId)}
      </>
    );

  return (
    <div className="space-y-6">
      {header && <PageHeader title={title} description={description} actions={shopId ? actions?.(shopId) : null} />}
      {body}
    </div>
  );
}
