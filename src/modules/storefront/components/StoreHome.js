"use client";

import Link from "next/link";
import { EmptyState, ErrorBanner, Icon, SkeletonRows } from "@/components/ui";
import { useShoppingShop, useStorefront, cartHref, ProductCard } from "@/modules/cart";
import { useRatingSummaries } from "@/modules/reviews/hooks/useReviews";
import { useI18n } from "@/i18n";
import HeroArt from "./HeroArt";
import StoreShell, { catalogHref } from "./StoreShell";

// Customer home (ui/agriquick_customer_home): shop ki patti, header (khoj, login, cart), hero, categories,
// do product sections (asli daam / stock / pack), "kisan kyun bharosa karte hain", footer. Bina login khulta hai.
const CATEGORY_ICON = {
  fertilizers: "package",
  seeds: "sprout",
  pesticides: "shield",
  insecticides: "bug",
  herbicides: "leaf",
  fungicides: "shieldCheck",
  "plant-growth-regulators": "flask",
  "farm-equipment": "tractor",
};

export default function StoreHome() {
  const { t } = useI18n();
  const { shopId, isPending, error, refetch } = useShoppingShop();
  const store = useStorefront(shopId);

  return (
    <StoreShell>
      <div className="flex flex-col gap-12 pb-8">
        {isPending || (shopId && store.isPending) ? (
          <SkeletonRows rows={8} />
        ) : error || store.error ? (
          <ErrorBanner error={error || store.error} onRetry={() => (error ? refetch() : store.refetch())} />
        ) : !shopId ? (
          <EmptyState icon="store" title={t("cart.shop.noneTitle")} message={t("cart.shop.noneMessage")} />
        ) : (
          <>
            <Hero categories={store.data.categories.length} />
            <Categories items={store.data.categories} />
            <ProductSection id="featured" title={t("store.featured.title")} badge={t("store.featured.badge")} hint={t("store.featured.hint")} products={store.data.featured} shopId={shopId} />
            <ProductSection title={t("store.seasonal.title")} hint={t("store.seasonal.hint")} products={store.data.seasonal} shopId={shopId} />
            {!store.data.featured.length && !store.data.seasonal.length && <EmptyState icon="package" title={t("store.empty.title")} message={t("store.empty.message")} />}
            <Trust />
          </>
        )}
      </div>
    </StoreShell>
  );
}

function Hero({ categories }) {
  const { t } = useI18n();
  return (
    <section className="relative grid grid-cols-1 items-center overflow-hidden rounded-card bg-primary text-primary-foreground lg:grid-cols-12">
      <div className="z-10 flex flex-col items-start gap-4 p-6 lg:col-span-6 lg:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
          <Icon name="badgeCheck" size={14} />
          {t("store.hero.badge")}
        </span>
        <h1 className="font-heading text-3xl font-bold leading-tight text-balance lg:text-[44px] lg:leading-[52px]">{t("store.hero.title")}</h1>
        <p className="max-w-prose text-base text-primary-container text-pretty">{t("store.hero.text")}</p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link href={cartHref.catalog} className="inline-flex items-center gap-2 rounded-theme bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90">
            {t("store.hero.shop")}
            <Icon name="chevronRight" size={18} />
          </Link>
          <a
            href="#categories"
            className="inline-flex items-center rounded-theme border border-primary-container px-5 py-3 text-sm font-semibold transition-colors hover:bg-secondary hover:text-secondary-foreground"
          >
            {t("store.hero.browse", { count: categories })}
          </a>
        </div>
      </div>
      <div className="h-64 w-full lg:col-span-6 lg:h-96">
        <HeroArt />
      </div>
    </section>
  );
}

function Categories({ items }) {
  const { t } = useI18n();
  if (!items.length) return null;
  return (
    <section id="categories" aria-labelledby="store-categories" className="flex scroll-mt-24 flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="store-categories" className="font-heading text-2xl font-semibold">
          {t("store.categories.title")}
        </h2>
        <Link href={cartHref.catalog} className="text-sm font-semibold text-primary hover:underline">
          {t("store.categories.all")}
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.slice(0, 8).map((c) => (
          <Link
            key={c.id}
            href={catalogHref({ category: c.id })}
            className="flex items-center gap-4 rounded-theme border border-border bg-surface p-4 transition-colors hover:border-primary hover:bg-surface-tint"
          >
            <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary">
              <Icon name={CATEGORY_ICON[c.slug] || "package"} size={22} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{c.name}</span>
              <span className="block text-sm text-muted">{t("store.categories.count", { count: c.productCount })}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function ProductSection({ id, title, badge, hint, products, shopId }) {
  const ratings = useRatingSummaries(products.map((p) => p.id)).data || {};
  if (!products.length) return null;
  return (
    <section id={id} aria-label={title} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-heading text-2xl font-semibold">{title}</h2>
          {badge && <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">{badge}</span>}
        </div>
        <span className="text-sm text-muted">{hint}</span>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} shopId={shopId} rating={ratings[p.id]} />
        ))}
      </div>
    </section>
  );
}

const TRUST = [
  { key: "brands", icon: "shieldCheck" },
  { key: "bill", icon: "receipt" },
  { key: "pickup", icon: "store" },
  { key: "pay", icon: "wallet" },
];

function Trust() {
  const { t } = useI18n();
  return (
    <section aria-labelledby="store-trust" className="flex flex-col gap-6 rounded-card bg-surface-tint p-6 lg:p-8">
      <div className="flex flex-col gap-1">
        <h2 id="store-trust" className="font-heading text-2xl font-semibold">
          {t("store.trust.title")}
        </h2>
        <p className="text-sm text-muted">{t("store.trust.text")}</p>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5">
        {TRUST.map((item) => (
          <div key={item.key} className="flex flex-col gap-2 rounded-theme border border-border bg-surface p-4">
            <Icon name={item.icon} size={26} className="text-primary" />
            <h3 className="font-semibold">{t(`store.trust.${item.key}.title`)}</h3>
            <p className="text-sm text-muted">{t(`store.trust.${item.key}.text`)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
