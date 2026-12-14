"use client";

import { useEffect, useState } from "react";
import { Button, EmptyState, ErrorBanner, Icon, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useCatalog } from "../hooks/useCartQueries";
import { useRatingSummaries } from "@/modules/reviews/hooks/useReviews";
import { CATALOG_SORTS } from "../config/cartOptions";
import ShoppingFrame from "./ShoppingFrame";
import ProductCard from "./ProductCard";
import CartLink from "./CartLink";
import { OffersStrip } from "@/modules/offers";

const PAGE_SIZE = 12;

// Customer: chuni hui shop ka maal (daam, stock, pack), khoj + sorting + sirf stock wale.
export default function CatalogPage() {
  const { t } = useI18n();
  return (
    <ShoppingFrame title={t("cart.catalog.title")} description={t("cart.catalog.description")} actions={(shopId) => <CartLink shopId={shopId} />}>
      {(shopId) => <CatalogGrid key={shopId} shopId={shopId} />}
    </ShoppingFrame>
  );
}

function CatalogGrid({ shopId }) {
  const { t } = useI18n();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name_asc");
  const [inStock, setInStock] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const catalog = useCatalog({ shopId, search, sort, inStock, page, limit: PAGE_SIZE });
  const products = catalog.data?.products || [];
  const ratings = useRatingSummaries(products.map((p) => p.id)).data || {};
  const hasFilters = Boolean(search || inStock);
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setInStock(false);
    setPage(1);
  };

  return (
    <section className="space-y-4">
      <OffersStrip shopId={shopId} />
      <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card md:flex-row md:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{t("common.search")}</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t("cart.catalog.searchPlaceholder")}
            className={`${controlClass} border-border pl-10`}
          />
        </label>
        <select
          aria-label={t("cart.catalog.sortLabel")}
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className={`${controlClass} border-border md:w-52`}
        >
          {CATALOG_SORTS.map((s) => (
            <option key={s} value={s}>
              {t(`cart.catalog.sort.${s}`)}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => {
              setInStock(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 accent-primary"
          />
          {t("cart.catalog.inStockOnly")}
        </label>
      </div>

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
                <Button size="sm" variant="secondary" onClick={clear}>
                  {t("cart.catalog.clearFilters")}
                </Button>
              )
            }
          />
        </div>
      ) : (
        <>
          <div
            aria-busy={catalog.isFetching}
            className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 ${catalog.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}
          >
            {products.map((p) => (
              <ProductCard key={p.id} product={p} shopId={shopId} rating={ratings[p.id]} />
            ))}
          </div>
          <div className="rounded-card border border-border bg-surface">
            <Pagination pagination={catalog.data?.pagination} onPageChange={setPage} disabled={catalog.isPlaceholderData} />
          </div>
        </>
      )}
    </section>
  );
}
