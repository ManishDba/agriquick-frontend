"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, OwnerBadge, PageHeader, Pagination, SkeletonRows, StatusBadge, Thumb, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopScopeFilter } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";
import { useProducts } from "../hooks/useProductQueries";
import useCatalogOptions from "../hooks/useCatalogOptions";
import { SORTS } from "../config/productOptions";
import { productHref } from "../config/navigation";

const PAGE_SIZE = 20;

// Products list: khoj (naam/SKU/barcode), category/brand/supplier/status/global-shop filter, sorting, pagination.
export default function ProductsManager() {
  const { t, locale } = useI18n();
  const { user: me, can } = useAuth();
  const isPlatform = me.role.scope === "platform";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    categoryId: "",
    brandId: "",
    supplierId: "",
    status: "",
    scope: "all",
    shopId: "",
  });
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  // Type karte waqt har akshar par request nahi: 350ms ruk kar
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  // Filter ke options: shop admin -> global + apni shop; platform -> global (shop chuni ho to wo bhi)
  const optionsShop = isPlatform ? (filters.shopId ? Number(filters.shopId) : null) : Number(me.shopId);
  const options = useCatalogOptions({ targetShopId: optionsShop, isPlatform });

  const products = useProducts({
    search,
    ...filters,
    shopId: isPlatform && filters.scope === "shop" ? filters.shopId : "",
    sort,
    page,
    limit: PAGE_SIZE,
  });
  const list = products.data?.products || [];
  const priceText = (p) =>
    p.priceRange ? (
      p.priceRange.min === p.priceRange.max ? (
        formatMoney(p.priceRange.min, locale)
      ) : (
        `${formatMoney(p.priceRange.min, locale)} - ${formatMoney(p.priceRange.max, locale)}`
      )
    ) : (
      <span className="font-sans text-xs font-normal text-muted">{t("products.noPrice")}</span>
    );
  const hasFilters = Boolean(search || Object.entries(filters).some(([k, v]) => (k === "scope" ? v !== "all" : v)));

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setFilters({
      categoryId: "",
      brandId: "",
      supplierId: "",
      status: "",
      scope: "all",
      shopId: "",
    });
    setPage(1);
  };

  const select = (key, allLabel, opts) => (
    <select aria-label={allLabel} value={filters[key]} onChange={(e) => setFilter(key)(e.target.value)} className={`${controlClass} border-border lg:w-48`}>
      <option value="">{allLabel}</option>
      {opts.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("products.title")}
        description={isPlatform ? t("products.platformDescription") : t("products.shopDescription")}
        actions={
          <>
            {can("product.update") && (
              <Link href={productHref.photos} className="inline-flex items-center gap-2 rounded-theme border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-surface-muted">
                <Icon name="imagePlus" />
                <span className="hidden sm:inline">{t("products.photos.nav")}</span>
              </Link>
            )}
            {can("product.create") && (
              <Link
                href={productHref.create}
                className="inline-flex items-center gap-2 rounded-theme bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
              >
                <Icon name="plus" />
                {t("products.add")}
              </Link>
            )}
          </>
        }
      />

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <label className="relative min-w-0 flex-1 lg:min-w-64">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("products.searchPlaceholder")} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters active={Object.entries(filters).filter(([k, v]) => (k === "scope" ? v !== "all" : v)).length}>
            <ShopScopeFilter
              scope={filters.scope}
              onScopeChange={setFilter("scope")}
              shopId={filters.shopId}
              onShopChange={setFilter("shopId")}
              isPlatform={isPlatform}
              extraOptions={
                isPlatform
                  ? []
                  : [
                      {
                        value: "mine",
                        label: t("products.inMyShop"),
                        icon: "badgeCheck",
                      },
                    ]
              }
            />
            {select(
              "categoryId",
              t("products.allCategories"),
              options.categories.map(({ value, label }) => ({ value, label })),
            )}
            {options.brands.length > 0 && select("brandId", t("products.allBrands"), options.brands)}
            {options.suppliers.length > 0 && select("supplierId", t("products.allSuppliers"), options.suppliers)}
            {select("status", t("common.allStatuses"), [
              { value: "active", label: t("common.active") },
              { value: "inactive", label: t("common.inactive") },
            ])}
            <label className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-muted">{t("products.sort")}</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className={`${controlClass} border-border lg:w-48`}
              >
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {t(`products.sorts.${s}`)}
                  </option>
                ))}
              </select>
            </label>
          </CollapsibleFilters>
        </div>

        {products.error && (
          <div className="p-4">
            <ErrorBanner error={products.error} onRetry={() => products.refetch()} />
          </div>
        )}

        {products.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !products.error ? (
          <EmptyState
            icon="package"
            title={t("products.emptyTitle")}
            message={hasFilters ? t("products.emptyMessage") : t("products.emptyStart")}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("products.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <>
            <ul aria-busy={products.isFetching} className={`divide-y divide-border md:hidden ${products.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
              {list.map((p) => (
                <li key={p.id} className="flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-surface-muted/40 md:flex-row md:items-center">
                  <Link href={productHref.details(p.id)} className="flex min-w-0 flex-1 items-center gap-3">
                    <Thumb url={p.images[0]?.url} icon="package" size={48} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block truncate text-xs text-muted">{[p.category?.name, p.brand?.name].filter(Boolean).join(" · ")}</span>
                      <span className="text-xs text-muted">{t("products.packs", { count: p.variants.length })}</span>
                    </span>
                  </Link>
                  <div className="flex flex-wrap items-center gap-2 pl-[60px] md:pl-0">
                    <OwnerBadge record={p} />
                    <StatusBadge status={p.status} />
                    {p.isGlobal && p.inShop === true && <Badge tone="success">{t("products.inShop")}</Badge>}
                    {p.isGlobal && p.inShop === false && <Badge tone="neutral">{t("products.notInShop")}</Badge>}
                    {p.gstRate === null && <Badge tone="warning">{t("products.gstNotSet")}</Badge>}
                  </div>
                  <div className="pl-[60px] font-mono text-sm font-semibold tabular-nums md:w-48 md:pl-0 md:text-right">{priceText(p)}</div>
                  <div className="flex gap-1 pl-[60px]">
                    <RowActions p={p} canUpdate={can("product.update")} />
                  </div>
                </li>
              ))}
            </ul>

            <div className={`hidden overflow-x-auto md:block ${products.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
              <table aria-busy={products.isFetching} className="w-full text-sm">
                <thead className="bg-surface-muted text-left text-xs font-semibold text-muted">
                  <tr>
                    <th className="px-4 py-3">{t("products.table.product")}</th>
                    <th className="px-4 py-3">{t("products.table.brand")}</th>
                    <th className="px-4 py-3">{t("products.table.category")}</th>
                    <th className="px-4 py-3">{t("products.table.packs")}</th>
                    <th className="px-4 py-3 text-right">{t("products.table.price")}</th>
                    <th className="px-4 py-3">{t("products.table.status")}</th>
                    <th className="px-4 py-3 text-right">{t("products.table.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {list.map((p) => (
                    <tr key={p.id} className="transition-colors hover:bg-surface-muted/40">
                      <td className="px-4 py-3">
                        <Link href={productHref.details(p.id)} className="flex min-w-0 items-center gap-3">
                          <Thumb url={p.images[0]?.url} icon="package" size={44} fit="contain" />
                          <span className="min-w-0">
                            <span className="block max-w-64 truncate font-semibold">{p.name}</span>
                            <OwnerBadge record={p} />
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3">{p.brand?.name || "-"}</td>
                      <td className="px-4 py-3">{p.category?.name || "-"}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                        {p.variants
                          .slice(0, 2)
                          .map((v) => v.name || `${v.packSize} ${p.unit}`)
                          .join(", ")}
                        {p.variants.length > 2 && <span className="text-muted"> +{p.variants.length - 2}</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold tabular-nums">{priceText(p)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge status={p.status} />
                          {p.isGlobal && p.inShop === true && <Badge tone="success">{t("products.inShop")}</Badge>}
                          {p.isGlobal && p.inShop === false && <Badge tone="neutral">{t("products.notInShop")}</Badge>}
                          {p.gstRate === null && <Badge tone="warning">{t("products.gstNotSet")}</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <RowActions p={p} canUpdate={can("product.update")} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <Pagination pagination={products.data?.pagination} onPageChange={setPage} disabled={products.isPlaceholderData} />
      </section>
    </div>
  );
}

/** Dekho / badlo (list aur table dono mein) */
function RowActions({ p, canUpdate }) {
  const { t } = useI18n();
  const cls = "inline-flex items-center gap-1.5 rounded-theme border border-border px-2.5 py-1.5 text-xs font-semibold transition-colors hover:bg-surface-muted";
  return (
    <>
      <Link href={productHref.details(p.id)} className={cls}>
        <Icon name="eye" size={14} />
        {t("products.view")}
      </Link>
      {p.canEdit && canUpdate && (
        <Link href={productHref.edit(p.id)} className={cls}>
          <Icon name="edit" size={14} />
          {t("products.edit")}
        </Link>
      )}
    </>
  );
}
