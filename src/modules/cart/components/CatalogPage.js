"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, EmptyState, ErrorBanner, Icon, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useCatalog, useStorefront } from "../hooks/useCartQueries";
import { useRatingSummaries } from "@/modules/reviews/hooks/useReviews";
import { CATALOG_SORTS } from "../config/cartOptions";
import ShoppingFrame from "./ShoppingFrame";
import ProductCard from "./ProductCard";
import { OffersStrip } from "@/modules/offers";

const PAGE_SIZE = 12;

// Customer catalog (ui/agriquick_product_catalog): baayen Filters (category, brand, stock), daayen title + ginti + sort
// + products. Khoj header se (?q=); home ki category tile se ?category=. Filters URL mein (share / back chalta hai).
export default function CatalogPage() {
  return <ShoppingFrame header={false}>{(shopId) => <CatalogBody key={shopId} shopId={shopId} />}</ShoppingFrame>;
}

const listParam = (v) => (v ? v.split(",").filter(Boolean) : []);

function CatalogBody({ shopId }) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const search = params.get("q") || "";
  const categories = listParam(params.get("category"));
  const brands = listParam(params.get("brand"));
  const inStock = params.get("stock") === "1";
  const sort = CATALOG_SORTS.includes(params.get("sort")) ? params.get("sort") : "popular";
  const page = Math.max(1, Number(params.get("page")) || 1);

  /** URL badlo (filter badle to page 1) */
  const setParams = (changes) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries({ page: "", ...changes })) {
      if (v === "" || v == null || (Array.isArray(v) && !v.length)) next.delete(k);
      else next.set(k, Array.isArray(v) ? v.join(",") : String(v));
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const toggle = (key, list, id) => setParams({ [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });

  const store = useStorefront(shopId);
  const catalog = useCatalog({ shopId, search, categoryId: categories.join(","), brandId: brands.join(","), sort, inStock, page, limit: PAGE_SIZE });
  const products = catalog.data?.products || [];
  const total = catalog.data?.pagination?.total ?? 0;
  const ratings = useRatingSummaries(products.map((p) => p.id)).data || {};
  const hasFilters = Boolean(search || categories.length || brands.length || inStock);
  const reset = () => router.replace(pathname, { scroll: false });

  const filters = (
    <Filters
      categories={store.data?.categories || []}
      brands={store.data?.brands || []}
      selectedCategories={categories}
      selectedBrands={brands}
      inStock={inStock}
      onCategory={(id) => toggle("category", categories, id)}
      onBrand={(id) => toggle("brand", brands, id)}
      onStock={(v) => setParams({ stock: v ? "1" : "" })}
      onReset={reset}
      canReset={hasFilters}
    />
  );

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <aside className="hidden lg:col-span-3 lg:block">{filters}</aside>

      <section className="space-y-4 sm:space-y-6 lg:col-span-9" aria-labelledby="catalog-title">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 id="catalog-title" className="font-heading text-xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
              {search ? t("cart.catalog.resultsFor", { q: search }) : t("cart.catalog.allTitle")}
            </h1>
            <p className="mt-1 text-sm text-muted">{catalog.isPending ? " " : t("cart.catalog.showing", { count: total })}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" icon="menu" className="shrink-0 lg:hidden" onClick={() => setFiltersOpen((v) => !v)} aria-expanded={filtersOpen}>
              {t("cart.catalog.filters")}
            </Button>
            <label className="aq-field">
              <span className="aq-field-label">{t("cart.catalog.sortLabel")}</span>
              <select value={sort} onChange={(e) => setParams({ sort: e.target.value === "popular" ? "" : e.target.value })} className={`${controlClass} border-border w-36 max-sm:min-h-9.5 max-sm:py-1 max-sm:text-sm sm:w-44`}>
                {CATALOG_SORTS.map((s) => (
                  <option key={s} value={s}>
                    {t(`cart.catalog.sort.${s}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {filtersOpen && <div className="lg:hidden">{filters}</div>}
        <OffersStrip shopId={shopId} />
        {catalog.error && <ErrorBanner error={catalog.error} onRetry={() => catalog.refetch()} />}

        {catalog.isPending ? (
          <div className="rounded-card border border-border bg-surface">
            <SkeletonRows rows={6} />
          </div>
        ) : products.length === 0 && !catalog.error ? (
          <div className="rounded-card border border-border bg-surface">
            <EmptyState
              icon="package"
              title={t("cart.catalog.emptyTitle")}
              message={hasFilters ? t("cart.catalog.emptyFiltered") : t("cart.catalog.emptyMessage")}
              action={
                hasFilters && (
                  <Button size="sm" variant="secondary" onClick={reset}>
                    {t("cart.catalog.clearFilters")}
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            <div aria-busy={catalog.isFetching} className={`grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3 2xl:grid-cols-4 ${catalog.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p} shopId={shopId} rating={ratings[p.id]} />
              ))}
            </div>
            {(catalog.data?.pagination?.pages || 1) > 1 && (
              <div className="rounded-card border border-border bg-surface">
                <Pagination pagination={catalog.data?.pagination} onPageChange={(p) => setParams({ page: p > 1 ? p : "" })} disabled={catalog.isPlaceholderData} />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

/** Filters panel (Stitch: Category, Brand ke checkbox; Reset all) */
function Filters({ categories, brands, selectedCategories, selectedBrands, inStock, onCategory, onBrand, onStock, onReset, canReset }) {
  const { t } = useI18n();
  const box = (checked) => `flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${checked ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface"}`;
  const Option = ({ id, label, count, checked, onChange, indent }) => (
    <li>
      <label className={`flex cursor-pointer items-center gap-2.5 rounded-theme px-1 py-1 text-sm hover:text-primary ${indent ? "pl-6" : ""}`}>
        <input type="checkbox" className="sr-only" checked={checked} onChange={() => onChange(String(id))} />
        <span aria-hidden className={box(checked)}>
          {checked && <Icon name="badgeCheck" size={12} />}
        </span>
        <span className="flex-1">{label}</span>
        <span className="text-xs tabular-nums text-muted">{count}</span>
      </label>
    </li>
  );
  return (
    <div className="space-y-5 rounded-card border border-border bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-semibold">{t("cart.catalog.filters")}</h2>
        {canReset && (
          <button type="button" onClick={onReset} className="text-sm font-semibold text-primary hover:underline">
            {t("cart.catalog.resetAll")}
          </button>
        )}
      </div>
      {categories.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="mb-2 font-semibold">{t("cart.catalog.categoryLabel")}</legend>
          <ul className="space-y-0.5">
            {categories.map((c) => (
              <Option key={c.id} id={c.id} label={c.name} count={c.productCount} indent={Boolean(c.parentId)} checked={selectedCategories.includes(String(c.id))} onChange={onCategory} />
            ))}
          </ul>
        </fieldset>
      )}
      {brands.length > 0 && (
        <fieldset className="space-y-2 border-t border-border pt-4">
          <legend className="mb-2 pt-4 font-semibold">{t("cart.catalog.brandLabel")}</legend>
          <ul className="space-y-0.5">
            {brands.map((b) => (
              <Option key={b.id} id={b.id} label={b.name} count={b.productCount} checked={selectedBrands.includes(String(b.id))} onChange={onBrand} />
            ))}
          </ul>
        </fieldset>
      )}
      <label className="flex items-center gap-2 border-t border-border pt-4 text-sm font-semibold">
        <input type="checkbox" checked={inStock} onChange={(e) => onStock(e.target.checked)} className="h-4 w-4 accent-[var(--aq-primary)]" />
        {t("cart.catalog.inStockOnly")}
      </label>
    </div>
  );
}
