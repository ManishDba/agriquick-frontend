"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Badge, Button, CollapsibleFilters, EmptyState, ErrorBanner, Icon, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { useBatches, useBatchSummary, useInventorySettings } from "../hooks/useInventoryQueries";
import { BATCH_STATUSES, BATCH_TONE } from "../config/inventoryOptions";
import InventoryHeader, { ChooseShop, useInventoryShop } from "./InventoryHeader";
import { AddBatchDialog, AdjustBatchDialog, EditBatchDialog } from "./BatchDialogs";

const PAGE_SIZE = 25;
const CARDS = ["expired", "d7", "d15", "d30"]; // suchna ki seemayein: 30 / 15 / 7 din + khatam

// Batch + expiry: upar expiry ke cards (chhoone par wahi list), neeche saare batch.
// URL: ?status= (suchna se), ?variantId= (stock list ke "Batches" se)
export default function BatchManager() {
  const { t } = useI18n();
  const { can } = useAuth();
  const shop = useInventoryShop();
  const params = useSearchParams();
  const canManage = can("inventory.manage");
  const [adding, setAdding] = useState(false);
  const variantId = params.get("variantId") || "";
  return (
    <div className="space-y-6">
      <InventoryHeader
        active="batches"
        title={t("inventory.batches.title")}
        description={t("inventory.batches.description")}
        shop={shop}
        actions={
          canManage &&
          shop.ready && (
            <Button icon="plus" onClick={() => setAdding(true)}>
              {t("inventory.batches.add")}
            </Button>
          )
        }
      />
      {shop.ready ? <BatchList key={shop.shopId} shopId={shop.shopId} variantId={variantId} canManage={canManage} onAdd={() => setAdding(true)} /> : <ChooseShop />}
      <AddBatchDialog open={adding} shopId={shop.shopId} variantId={variantId} onClose={() => setAdding(false)} />
    </div>
  );
}

function BatchList({ shopId, variantId, canManage, onAdd }) {
  const { t, locale } = useI18n();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get("status") || "";
  const status = [...BATCH_STATUSES, "expiring"].includes(raw) ? raw : "";
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [includeEmpty, setIncludeEmpty] = useState(false);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type: "edit" | "adjust", batch }

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const setParam = (key, value) => {
    const q = new URLSearchParams(params.toString());
    if (value) q.set(key, value);
    else q.delete(key);
    router.replace(`${pathname}${q.toString() ? `?${q}` : ""}`, { scroll: false });
    setPage(1);
  };

  const summary = useBatchSummary(shopId);
  const settings = useInventorySettings(shopId);
  const batches = useBatches({ shopId, search, status, variantId, includeEmpty: includeEmpty || undefined, page, limit: PAGE_SIZE });
  const list = batches.data?.batches || [];
  const s = summary.data;
  const hasFilters = Boolean(search || status || variantId);
  const row = { canManage, onEdit: (batch) => setDialog({ type: "edit", batch }), onAdjust: (batch) => setDialog({ type: "adjust", batch }) };

  return (
    <>
      <ErrorBanner error={summary.error} onRetry={() => summary.refetch()} />
      {s && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {CARDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={status === k}
              onClick={() => setParam("status", status === k ? "" : k)}
              className={`touch-manipulation rounded-card border bg-surface p-4 text-left shadow-card transition-colors hover:border-primary ${status === k ? "border-primary ring-2 ring-primary/20" : "border-border"}`}
            >
              <span className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Icon name={k === "expired" ? "ban" : "clock"} size={16} className={s.statuses[k].count > 0 && (k === "expired" || k === "d7") ? "text-danger" : "text-primary"} />
                {t(`inventory.batches.status.${k}`)}
              </span>
              <span className={`mt-1 block font-mono text-2xl font-bold tabular-nums ${s.statuses[k].count > 0 && k === "expired" ? "text-danger" : ""}`}>{s.statuses[k].count}</span>
              <span className="block truncate text-xs text-muted">
                {t("inventory.batches.cardQuantity", { quantity: formatQty(s.statuses[k].quantity, locale), value: formatMoney(s.statuses[k].value, locale) })}
              </span>
            </button>
          ))}
        </div>
      )}
      {s?.statuses.expired.count > 0 && <Notice tone="danger">{t("inventory.batches.alertExpired", { count: s.statuses.expired.count })}</Notice>}
      {s?.statuses.d7.count > 0 && <Notice tone="warning">{t("inventory.batches.alertSoon", { count: s.statuses.d7.count })}</Notice>}
      {s?.unbatchedPacks > 0 && <Notice>{t("inventory.batches.unbatched", { count: s.unbatchedPacks })}</Notice>}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        {variantId && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-tint px-4 py-2 text-sm">
            <span className="font-semibold text-primary">
              {t("inventory.historyList.packFilter")}
              {list[0] && `: ${list[0].product.name} · ${list[0].variant.name}`}
            </span>
            <Button size="sm" variant="ghost" onClick={() => setParam("variantId", "")}>
              {t("inventory.historyList.showAll")}
            </Button>
          </div>
        )}
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("inventory.batches.searchPlaceholder")} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters active={(status ? 1 : 0) + (includeEmpty ? 1 : 0)}>
            <select aria-label={t("inventory.colStatus")} value={status} onChange={(e) => setParam("status", e.target.value)} className={`${controlClass} border-border lg:w-60`}>
              <option value="">{t("inventory.batches.filterAll")}</option>
              <option value="expiring">{t("inventory.batches.filterExpiring")}</option>
              {BATCH_STATUSES.map((k) => (
                <option key={k} value={k}>
                  {t(`inventory.batches.status.${k}`)}
                </option>
              ))}
            </select>
            <label className="flex min-h-11 items-center gap-2 text-sm sm:min-h-0">
              <input
                type="checkbox"
                checked={includeEmpty}
                onChange={(e) => {
                  setIncludeEmpty(e.target.checked);
                  setPage(1);
                }}
                className="h-5 w-5 accent-primary sm:h-4 sm:w-4"
              />
              {t("inventory.batches.showEmpty")}
            </label>
          </CollapsibleFilters>
        </div>

        {batches.error && (
          <div className="p-4">
            <ErrorBanner error={batches.error} onRetry={() => batches.refetch()} />
          </div>
        )}
        {batches.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !batches.error ? (
          <EmptyState
            icon="calendar"
            title={t("inventory.batches.emptyTitle")}
            message={t(hasFilters ? "inventory.batches.emptyMessage" : "inventory.batches.emptyStart")}
            action={
              canManage && (
                <Button size="sm" icon="plus" onClick={onAdd}>
                  {t("inventory.batches.add")}
                </Button>
              )
            }
          />
        ) : (
          <div className={batches.isPlaceholderData ? "opacity-60 transition-opacity" : ""} aria-busy={batches.isFetching}>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-sm">
                <thead className="border-b border-border bg-surface-muted">
                  <tr>
                    {["colProduct", "colBatch", "colExpiry", "colQuantity", "colPurchase", "colSelling", "colActions"].map((k) => (
                      <th key={k} scope="col" className={`whitespace-nowrap px-4 py-3 text-xs font-semibold text-muted ${["colProduct", "colBatch", "colExpiry"].includes(k) ? "text-left" : "text-right"}`}>
                        {t(`inventory.batches.${k}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {list.map((b) => (
                    <tr key={b.id} className={b.quantity <= 0 ? "opacity-60" : ""}>
                      <td className="max-w-72 px-4 py-3">
                        <span className="block truncate font-semibold">{b.product.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {b.variant.name} · <span className="font-mono">{b.variant.sku}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-mono font-semibold">{b.batchNumber}</span>
                        {b.mfgDate && <span className="block text-xs text-muted">{t("inventory.batches.mfg", { date: formatDate(b.mfgDate, locale) })}</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Expiry batch={b} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">{formatQty(b.quantity, locale)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-muted">{formatMoney(b.purchasePrice, locale)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {b.sellingPrice == null ? <span className="font-sans text-xs text-muted">{t("inventory.batches.normalPrice")}</span> : formatMoney(b.sellingPrice, locale)}
                      </td>
                      <td className="px-4 py-3">
                        <Actions batch={b} {...row} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border lg:hidden">
              {list.map((b) => (
                <li key={b.id} className={`space-y-2 px-4 py-3 ${b.quantity <= 0 ? "opacity-60" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold leading-snug">{b.product.name}</p>
                      <p className="text-xs text-muted">
                        {b.variant.name} · {t("inventory.batches.batch")} <span className="font-mono font-semibold text-text">{b.batchNumber}</span>
                      </p>
                    </div>
                    <span className="shrink-0 text-right font-mono text-lg font-bold tabular-nums">{formatQty(b.quantity, locale)}</span>
                  </div>
                  <Expiry batch={b} />
                  <Actions batch={b} {...row} />
                </li>
              ))}
            </ul>
          </div>
        )}
        <Pagination pagination={batches.data?.pagination} onPageChange={setPage} disabled={batches.isPlaceholderData} />
      </section>

      <EditBatchDialog batch={dialog?.type === "edit" ? dialog.batch : null} shopId={shopId} onClose={() => setDialog(null)} />
      <AdjustBatchDialog batch={dialog?.type === "adjust" ? dialog.batch : null} shopId={shopId} defaultMin={settings.data?.defaultMinStock ?? 0} onClose={() => setDialog(null)} />
    </>
  );
}

function Expiry({ batch }) {
  const { t, locale } = useI18n();
  const d = batch.daysLeft;
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {batch.expiryDate && <span className="font-medium">{formatDate(batch.expiryDate, locale)}</span>}
      <Badge tone={BATCH_TONE[batch.status]}>
        {d === null ? t("inventory.batches.status.no_expiry") : d < 0 ? `${t("inventory.batches.status.expired")} · ${t("inventory.batches.daysAgo", { days: -d })}` : d === 0 ? t("inventory.batches.today") : t("inventory.batches.daysLeft", { days: d })}
      </Badge>
    </span>
  );
}

function Actions({ batch, canManage, onEdit, onAdjust }) {
  const { t } = useI18n();
  if (!canManage) return null;
  return (
    <div className="flex flex-wrap gap-2 lg:justify-end lg:gap-1">
      <Button size="sm" variant="secondary" onClick={() => onAdjust(batch)}>
        {t(batch.status === "expired" && batch.quantity > 0 ? "inventory.batches.removeExpired" : "inventory.batches.adjust")}
      </Button>
      <Button size="sm" variant="ghost" icon="edit" onClick={() => onEdit(batch)}>
        {t("inventory.batches.edit")}
      </Button>
    </div>
  );
}

function Notice({ tone, children }) {
  const cls = tone === "danger" ? "bg-danger-container text-danger" : tone === "warning" ? "bg-accent/25" : "bg-surface-tint";
  return (
    <p role="status" className={`flex items-start gap-2 rounded-theme px-4 py-2.5 text-sm font-medium ${cls}`}>
      <Icon name={tone ? "alert" : "calendar"} size={16} className="mt-0.5" />
      {children}
    </p>
  );
}
