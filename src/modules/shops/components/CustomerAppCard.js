"use client";

import { DetailCard, ErrorBanner, SkeletonRows, Switch, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useCustomerApp, useSetCustomerFeature } from "../hooks/useShopQueries";

// Grahak ke app mein kya dikhe: shop admin apni shop, super admin koi bhi. Toggle dabate hi save.
// Key backend (config/features.js CUSTOMER_FEATURES) wali hi. shop_pickup yahan nahi: wo "Shop rules" mein hai.
const GROUPS = [
  { key: "home", items: ["home_banner", "home_categories", "home_trust", "offers", "home_featured", "home_seasonal"] },
  { key: "products", items: ["stock_count", "reviews", "wishlist", "shop_contact"] },
  { key: "account", items: ["invoices", "khata", "collections", "delivery", "complaints"] },
];

export default function CustomerAppCard({ shopId }) {
  const { t } = useI18n();
  const notify = useNotify();
  const query = useCustomerApp(shopId);
  const set = useSetCustomerFeature(shopId);
  const byKey = new Map((query.data?.items || []).map((i) => [i.key, i]));
  const toggle = (key, visible) =>
    set.mutate({ key, visible }, { onSuccess: () => notify.success(t(visible ? "shops.customerApp.shown" : "shops.customerApp.hidden", { name: t(`shops.customerApp.item.${key}`) })), onError: notify.error });

  return (
    <DetailCard title={t("shops.customerApp.title")} icon="smartphone">
      <p className="-mt-2 mb-3 text-sm text-muted">{t("shops.customerApp.hint")}</p>
      {query.error ? (
        <ErrorBanner error={query.error} onRetry={() => query.refetch()} />
      ) : query.isPending ? (
        <SkeletonRows rows={6} />
      ) : (
        <div className="space-y-5">
          {GROUPS.map((g) => (
            <section key={g.key} aria-labelledby={`customer-app-${g.key}`}>
              <h3 id={`customer-app-${g.key}`} className="text-sm font-semibold text-muted">
                {t(`shops.customerApp.group.${g.key}`)}
              </h3>
              <ul className="grid gap-x-8 sm:grid-cols-2">
                {g.items
                  .map((key) => byKey.get(key))
                  .filter(Boolean)
                  .map((i) => (
                    <li key={i.key} className="flex items-center justify-between gap-3 border-b border-border py-2">
                      <span className="min-w-0">
                        <span id={`customer-app-${i.key}`} className="block text-sm font-semibold">
                          {t(`shops.customerApp.item.${i.key}`)}
                        </span>
                        <span className="block text-xs text-muted">{t(i.available ? `shops.customerApp.about.${i.key}` : "shops.customerApp.notInShop")}</span>
                      </span>
                      <Switch checked={i.available && i.visible} labelledBy={`customer-app-${i.key}`} disabled={!i.available || set.isPending} onChange={(visible) => toggle(i.key, visible)} />
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </DetailCard>
  );
}
