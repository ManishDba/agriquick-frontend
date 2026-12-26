"use client";

import Link from "next/link";
import { EmptyState, ErrorBanner, Icon, SkeletonRows } from "@/components/ui";
import { useShoppingShop, useStorefront, cartHref, ProductCard } from "@/modules/cart";
import { useRatingSummaries } from "@/modules/reviews/hooks/useReviews";
import { useI18n } from "@/i18n";
import HeroArt from "./HeroArt";
import { OffersStrip } from "@/modules/offers";
import { ThemeBanners, activeThemeBanners } from "@/modules/theme";
import { useTheme } from "@/theme/ThemeProvider";
import StoreShell, { catalogHref, categoryIcon } from "./StoreShell";

// Customer home (ui/agriquick_customer_home): shop ki patti, header (khoj, login, cart), hero, categories,
// bharose ki patti, offers, do product sections (asli daam / stock / pack), footer. Bina login khulta hai.
export default function StoreHome() {
  const { t } = useI18n();
  const { shopId, isPending, error, refetch } = useShoppingShop();
  const store = useStorefront(shopId);
  const { theme } = useTheme();
  // Admin ne banner lagaye (Settings > Theme) -> hero mein wahi; nahi to apna hara hero
  const hasBanners = activeThemeBanners(theme).length > 0;
  const show = (key) => !store.data.hidden?.includes(key); // shop ne kaunse hisse dikhane chune

  return (
    <StoreShell>
      <div className="flex flex-col gap-6 pb-8 md:gap-10">
        {isPending || (shopId && store.isPending) ? (
          <SkeletonRows rows={8} />
        ) : error || store.error ? (
          <ErrorBanner error={error || store.error} onRetry={() => (error ? refetch() : store.refetch())} />
        ) : !shopId ? (
          <EmptyState icon="store" title={t("cart.shop.noneTitle")} message={t("cart.shop.noneMessage")} />
        ) : (
          <>
            {!show("home_banner") ? (
              <h1 className="sr-only">{t("store.hero.title")}</h1>
            ) : hasBanners ? (
              <>
                <h1 className="sr-only">{t("store.hero.title")}</h1>
                <ThemeBanners imageClassName="aspect-[16/9] sm:aspect-[2/1] lg:aspect-[3/1]" />
              </>
            ) : (
              <Hero categories={store.data.categories.length} pickup={show("shop_pickup")} />
            )}
            {show("home_categories") && <Categories items={store.data.categories} />}
            {show("home_trust") && <Trust pickup={show("shop_pickup")} />}
            <OffersStrip shopId={shopId} />
            {show("home_featured") && <ProductSection id="featured" title={t("store.featured.title")} badge={t("store.featured.badge")} hint={show("shop_pickup") ? t("store.featured.hint") : null} products={store.data.featured} shopId={shopId} />}
            {show("home_seasonal") && <ProductSection title={t("store.seasonal.title")} hint={t("store.seasonal.hint")} products={store.data.seasonal} shopId={shopId} />}
            {/* Dono product hisse band: home se saaman tak ka raasta bana rahe */}
            {!show("home_featured") && !show("home_seasonal") && (
              <Link href={catalogHref()} className="mx-auto inline-flex min-h-11 items-center gap-2 rounded-theme bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground">
                <Icon name="store" />
                {t("store.nav.allProducts")}
              </Link>
            )}
            {!store.data.featured.length && !store.data.seasonal.length && <EmptyState icon="package" title={t("store.empty.title")} message={t("store.empty.message")} />}
          </>
        )}
      </div>
    </StoreShell>
  );
}

function Hero({ categories, pickup }) {
  const { t } = useI18n();
  return (
    // Phone (design): chhota card - baayein likha + "Shop now", daayein khet ki tasveer. Tablet / PC: bada.
    <section className="relative grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-stretch overflow-hidden rounded-card bg-primary text-primary-foreground md:grid-cols-1 md:items-center lg:grid-cols-12">
      <div className="z-10 flex flex-col items-start justify-center gap-3 p-4 sm:p-6 md:gap-4 lg:col-span-6 lg:p-12">
        <span className="hidden items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground md:inline-flex">
          <Icon name="badgeCheck" size={14} />
          {t("store.hero.badge")}
        </span>
        <h1 className="font-heading text-xl font-bold leading-tight text-balance sm:text-2xl md:text-3xl lg:text-[44px] lg:leading-[52px]">{t("store.hero.title")}</h1>
        <p className="hidden max-w-prose text-base text-primary-container text-pretty md:block">{t(pickup ? "store.hero.text" : "store.hero.textDelivery")}</p>
        <div className="flex flex-wrap items-center gap-3 md:pt-1">
          <Link href={cartHref.catalog} className="inline-flex items-center gap-1.5 rounded-theme bg-accent px-4 py-2 text-sm font-semibold shadow-card md:gap-2 md:px-6 md:py-3 text-accent-foreground transition-opacity hover:opacity-90">
            {t("store.hero.shop")}
            <Icon name="chevronRight" size={18} />
          </Link>
          <a
            href="#categories"
            className="hidden items-center rounded-theme border border-primary-container px-5 py-3 md:inline-flex text-sm font-semibold transition-colors hover:bg-secondary hover:text-secondary-foreground"
          >
            {t("store.hero.browse", { count: categories })}
          </a>
        </div>
      </div>
      <div className="h-full min-h-40 w-full md:h-64 md:min-h-0 lg:col-span-6 lg:h-96">
        <HeroArt />
      </div>
    </section>
  );
}

function Categories({ items }) {
  const { t } = useI18n();
  if (!items.length) return null;
  return (
    <section id="categories" aria-labelledby="store-categories" className="flex scroll-mt-24 flex-col gap-3 sm:gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="store-categories" className="font-heading text-lg font-semibold sm:text-2xl">
          {t("store.categories.title")}
        </h2>
        <Link href={cartHref.catalog} className="inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-primary hover:underline">
          {t("store.categories.all")}
          <Icon name="chevronRight" size={16} />
        </Link>
      </div>
      {/* Phone: ek line, ungli se sarkao; badi screen: grid */}
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
        {items.filter((c) => !c.parentId).slice(0, 12).map((c) => (
          <Link
            key={c.id}
            href={catalogHref({ category: c.id })}
            className="group flex w-[5.75rem] shrink-0 snap-start flex-col items-center gap-1.5 rounded-card border border-border bg-surface px-1.5 py-2.5 text-center shadow-card sm:w-auto sm:gap-2 sm:p-4 sm:w-auto transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary hover:shadow-raised sm:p-4"
          >
            <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-tint text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:h-16 sm:w-16 [&_svg]:h-[22px] [&_svg]:w-[22px] sm:[&_svg]:h-7 sm:[&_svg]:w-7">
              <Icon name={categoryIcon(c.slug)} size={28} />
            </span>
            <span className="line-clamp-2 text-xs font-semibold leading-tight sm:text-sm">{c.name}</span>
            <span className="hidden text-xs text-muted sm:block">{t("store.categories.count", { count: c.productCount })}</span>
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
    <section id={id} aria-label={title} className="flex flex-col gap-3 sm:gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-heading text-lg font-semibold sm:text-2xl">{title}</h2>
          {badge && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground sm:px-2.5 sm:text-xs">{badge}</span>}
        </div>
        <span className="text-xs text-muted sm:text-sm">{hint}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4 2xl:grid-cols-5">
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

function Trust({ pickup }) {
  const { t } = useI18n();
  const items = pickup ? TRUST : TRUST.map((i) => (i.key === "pickup" ? { key: "delivery", icon: "truck" } : i)); // dukaan se lena band
  return (
    <section aria-label={t("store.trust.title")} className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.key} className="flex items-center gap-2 bg-surface-tint p-2.5 sm:gap-3 sm:p-4">
          <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground sm:h-10 sm:w-10 [&_svg]:h-4 [&_svg]:w-4 sm:[&_svg]:h-5 sm:[&_svg]:w-5">
            <Icon name={item.icon} size={20} />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold leading-tight sm:text-sm">{t(`store.trust.${item.key}.title`)}</span>
            <span className="mt-0.5 line-clamp-2 hidden text-xs text-muted xl:block">{t(`store.trust.${item.key}.text`)}</span>
          </span>
        </div>
      ))}
    </section>
  );
}
