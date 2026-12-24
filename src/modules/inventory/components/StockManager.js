"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Icon,
  Pagination,
  SegmentedControl,
  SkeletonRows,
  Thumb,
  controlClass, } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { parentOptions, useCategoryTree } from "@/modules/categories";
import { useBrands } from "@/modules/brands";
import { isFeatureEnabled } from "@/config/features";
import { useI18n } from "@/i18n";
import { formatDate, formatQty } from "@/lib/format";
import { useStock, useStockSummary } from "../hooks/useInventoryQueries";
import { STOCK_SORTS } from "../config/inventoryOptions";
import { inventoryHref } from "../config/navigation";
import InventoryHeader, { ChooseShop, useInventoryShop } from "./InventoryHeader";
import AdjustStockDialog from "./AdjustStockDialog";
import StockSettingsDialog from "./StockSettingsDialog";

const PAGE_SIZE = 25;
const STATUS_TONE = { in_stock: "success", low: "warning", out: "danger" };

// Stock list: low/out alerts, khoj, category/brand/haalat filter, sort, pagination, stock badlo.
export default function StockManager() {
  const { t } = useI18n();
  const { can } = useAuth();
  const shop = useInventoryShop();
  const canManage = can("inventory.manage");
  const summary = useStockSummary(shop.shopId, { enabled: shop.ready });
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="space-y-6">
      <InventoryHeader
        active="stock"
        title={t("inventory.title")}
        description={t("inventory.description")}
        shop={shop}
        actions={
          canManage &&
          shop.ready && (
            <Button variant="secondary" icon="settings" onClick={() => setSettingsOpen(true)} disabled={!summary.data}>
              {t("inventory.settings")}
            </Button>
          )
        }
      />
      {shop.ready ? <StockList key={shop.shopId} shopId={shop.shopId} summary={summary} canManage={canManage} /> : <ChooseShop />}
      <StockSettingsDialog open={settingsOpen} settings={summary.data?.settings} shopId={shop.shopId} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

function StockList({ shopId, summary, canManage }) {
  const { t, locale } = useI18n();
  const { user: me } = useAuth();
  const isPlatform = me.role.scope === "platform";
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ categoryId: "", brandId: "", stockStatus: "" });
  const [sort, setSort] = useState("name_asc");
  const [page, setPage] = useState(1);
  const [adjusting, setAdjusting] = useState(null);

  // Type karte waqt har akshar par request nahi: 350ms ruk kar
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const filterShop = isPlatform ? Number(shopId) : Number(me.shopId);
  const tree = useCategoryTree(isPlatform ? filterShop : null);
  const brands = useBrands({ status: "active", limit: 100, shopId: isPlatform ? filterShop : "" }, { enabled: isFeatureEnabled("brands") });
  const stock = useStock({ shopId, search, ...filters, sort, page, limit: PAGE_SIZE });
  const list = stock.data?.items || [];
  const s = summary.data;
  const hasFilters = Boolean(search || Object.values(filters).some(Boolean));

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setFilters({ categoryId: "", brandId: "", stockStatus: "" });
    setPage(1);
  };
  const fmt = (v) => formatQty(v, locale);

  return (
    <>
      {/* Minimum stock alerts */}
      {s && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <SummaryCard label={t("inventory.summary.total")} value={s.total} icon="package" />
          <SummaryCard label={t("inventory.summary.low")} value={s.lowStock} icon="alert" tone="warning" onClick={() => setFilter("stockStatus")("low")} />
          <SummaryCard label={t("inventory.summary.out")} value={s.outOfStock} icon="alert" tone="danger" onClick={() => setFilter("stockStatus")("out")} />
          <SummaryCard label={t("inventory.summary.reserved")} value={s.withReserved} icon="lock" />
        </div>
      )}
      {s && (s.lowStock > 0 || s.outOfStock > 0) && filters.stockStatus === "" && (
        <p role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-theme bg-accent/25 px-4 py-2.5 text-sm font-medium">
          <span className="flex items-center gap-2">
            <Icon name="alert" size={16} />
            {t("inventory.summary.alert", { low: s.lowStock, out: s.outOfStock })}
          </span>
          <Button size="sm" variant="secondary" onClick={() => setFilter("stockStatus")("low")}>
            {t("inventory.summary.show")}
          </Button>
        </p>
      )}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <label className="relative min-w-0 flex-1 lg:min-w-64">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("inventory.searchPlaceholder")}
              className={`${controlClass} border-border pl-10`}
            />
          </label>
          <CollapsibleFilters>
          <SegmentedControl
            label={t("inventory.colStatus")}
            value={filters.stockStatus}
            onChange={setFilter("stockStatus")}
            options={[
              { value: "", label: t("inventory.status.all") },
              { value: "low", label: t("inventory.status.low") },
              { value: "out", label: t("inventory.status.out") },
              { value: "in_stock", label: t("inventory.status.in_stock") },
            ]}
          />
          <select
            aria-label={t("inventory.allCategories")}
            value={filters.categoryId}
            onChange={(e) => setFilter("categoryId")(e.target.value)}
            className={`${controlClass} border-border lg:w-48`}
          >
            <option value="">{t("inventory.allCategories")}</option>
            {parentOptions(tree.data?.tree || [], { targetShopId: filterShop, maxDepth: Infinity }).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {isFeatureEnabled("brands") && (
            <select
              aria-label={t("inventory.allBrands")}
              value={filters.brandId}
              onChange={(e) => setFilter("brandId")(e.target.value)}
              className={`${controlClass} border-border lg:w-44`}
            >
              <option value="">{t("inventory.allBrands")}</option>
              {(brands.data?.brands || []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
          <label className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-muted">{t("inventory.sort")}</span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className={`${controlClass} border-border lg:w-52`}
            >
              {STOCK_SORTS.map((k) => (
                <option key={k} value={k}>
                  {t(`inventory.sorts.${k}`)}
                </option>
              ))}
            </select>
          </label>
          </CollapsibleFilters>
        </div>

        {stock.error && (
          <div className="p-4">
            <ErrorBanner error={stock.error} onRetry={() => stock.refetch()} />
          </div>
        )}

        {stock.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !stock.error ? (
          <EmptyState
            icon="warehouse"
            title={t("inventory.emptyTitle")}
            message={hasFilters ? t("inventory.emptyMessage") : t("inventory.emptyStart")}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("inventory.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <div className={stock.isPlaceholderData ? "opacity-60 transition-opacity" : ""} aria-busy={stock.isFetching}>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-sm">
                <thead className="border-b border-border bg-surface-muted">
                  <tr>
                    {["colProduct", "colOnHand", "colReserved", "colAvailable", "colMin", "colStatus", "colActions"].map((k) => (
                      <th
                        key={k}
                        scope="col"
                        className={`px-4 py-3 text-xs font-semibold text-muted ${k === "colProduct" || k === "colStatus" ? "text-left" : "text-right"}`}
                      >
                        {t(`inventory.${k}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {list.map((i) => (
                    <tr key={i.variantId} className={i.product.status !== "active" || i.variant.status !== "active" ? "opacity-60" : ""}>
                      <td className="max-w-80 px-4 py-3">
                        <ProductCell item={i} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {fmt(i.quantity)}
                        <ExpiryNote item={i} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-muted">{fmt(i.reserved)}</td>
                      <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${i.available <= 0 ? "text-danger" : ""}`}>
                        {fmt(i.available)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-muted">
                        {i.minStock != null
                          ? fmt(i.minStock)
                          : i.minLevel > 0
                            ? t("inventory.minDefault", { value: fmt(i.minLevel) })
                            : t("inventory.minNone")}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[i.stockStatus]}>{t(`inventory.status.${i.stockStatus}`)}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <RowActions item={i} shopId={shopId} canManage={canManage} onAdjust={() => setAdjusting(i)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / tablet: cards */}
            <ul className="divide-y divide-border lg:hidden">
              {list.map((i) => (
                <li key={i.variantId} className="space-y-2 px-4 py-3">
                  <ProductCell item={i} />
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-[52px] text-xs">
                    <span>
                      {t("inventory.colAvailable")}:{" "}
                      <strong className={`font-mono ${i.available <= 0 ? "text-danger" : ""}`}>{fmt(i.available)}</strong>
                    </span>
                    <span className="text-muted">
                      {t("inventory.colOnHand")}: <span className="font-mono">{fmt(i.quantity)}</span>
                    </span>
                    {i.reserved > 0 && (
                      <span className="text-muted">
                        {t("inventory.colReserved")}: <span className="font-mono">{fmt(i.reserved)}</span>
                      </span>
                    )}
                    <Badge tone={STATUS_TONE[i.stockStatus]}>{t(`inventory.status.${i.stockStatus}`)}</Badge>
                    <ExpiryNote item={i} />
                  </div>
                  <div className="pl-[52px]">
                    <RowActions item={i} shopId={shopId} canManage={canManage} onAdjust={() => setAdjusting(i)} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Pagination pagination={stock.data?.pagination} onPageChange={setPage} disabled={stock.isPlaceholderData} />
      </section>

      <AdjustStockDialog
        item={adjusting}
        shopId={shopId}
        defaultMin={summary.data?.settings?.defaultMinStock ?? 0}
        onClose={() => setAdjusting(null)}
      />
    </>
  );
}

function ProductCell({ item }) {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Thumb url={item.product.imageUrl} icon="package" size={40} />
      <div className="min-w-0">
        <p className="truncate font-semibold">{item.product.name}</p>
        <p className="truncate text-xs text-muted">
          {item.variant.name} · <span className="font-mono">{item.variant.sku}</span>
          {item.product.isGlobal && ` · ${t("inventory.global")}`}
          {(item.product.status !== "active" || item.variant.status !== "active") && ` · ${t("inventory.inactive")}`}
        </p>
      </div>
    </div>
  );
}

/** Batch se: kitna expired pada hai (bikta nahi), warna agli expiry */
function ExpiryNote({ item }) {
  const { t, locale } = useI18n();
  if (item.expired > 0) return <span className="block whitespace-nowrap font-sans text-[11px] font-semibold text-danger">{t("inventory.batches.expiredQty", { value: formatQty(item.expired, locale) })}</span>;
  if (item.nextExpiry) return <span className="block whitespace-nowrap font-sans text-[11px] text-muted">{t("inventory.batches.nextExpiry", { date: formatDate(item.nextExpiry, locale) })}</span>;
  return null;
}

function RowActions({ item, shopId, canManage, onAdjust }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-1 lg:justify-end">
      {canManage && (
        <Button size="sm" variant="secondary" icon="edit" onClick={onAdjust}>
          {t("inventory.adjust")}
        </Button>
      )}
      <Link
        href={inventoryHref.batches({ shopId, variantId: item.variantId })}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-theme px-2.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-text sm:min-h-0"
      >
        <Icon name="calendar" size={14} />
        {t("inventory.tabs.batches")}
      </Link>
      <Link
        href={inventoryHref.history({ shopId, variantId: item.variantId })}
        className="inline-flex items-center gap-1.5 rounded-theme px-2.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-text"
      >
        <Icon name="history" size={14} />
        {t("inventory.history")}
      </Link>
    </div>
  );
}

function SummaryCard({ label, value, icon, tone, onClick }) {
  const toneClass = tone === "danger" && value > 0 ? "text-danger" : tone === "warning" && value > 0 ? "text-accent-foreground" : "text-primary";
  const content = (
    <>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-tint ${toneClass}`}>
        <Icon name={icon} size={18} />
      </span>
      <span className="min-w-0 text-left">
        <span className="block font-mono text-xl font-bold tabular-nums">{value}</span>
        <span className="block truncate text-xs text-muted">{label}</span>
      </span>
    </>
  );
  const cls = "flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-card";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition-colors hover:border-primary`}>
      {content}
    </button>
  ) : (
    <div className={cls}>{content}</div>
  );
}
