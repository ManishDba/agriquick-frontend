"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate, formatQty } from "@/lib/format";
import { useMovements } from "../hooks/useInventoryQueries";
import { ALL_REASONS, MOVEMENT_TYPES } from "../config/inventoryOptions";
import InventoryHeader, { ChooseShop, useInventoryShop } from "./InventoryHeader";

const TYPE_TONE = { add: "success", remove: "danger", set: "info" };
const PAGE_SIZE = 25;

// Stock ka itihaas: tareekh, pack, badlaav (+/-), pehle -> baad, wajah, note, kisne.
// ?variantId= ho to sirf us pack ka (stock list ke "History" se).
export default function MovementHistory() {
  const { t } = useI18n();
  const shop = useInventoryShop();
  return (
    <div className="space-y-6">
      <InventoryHeader active="history" title={t("inventory.historyTitle")} description={t("inventory.historyDescription")} shop={shop} />
      {shop.ready ? <HistoryList key={shop.shopId} shopId={shop.shopId} /> : <ChooseShop />}
    </div>
  );
}

function HistoryList({ shopId }) {
  const { t, locale } = useI18n();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const variantId = params.get("variantId") || "";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ type: "", reason: "", from: "", to: "" });
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const movements = useMovements({ shopId, variantId, search, ...filters, page, limit: PAGE_SIZE });
  const list = movements.data?.movements || [];
  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };
  const showAllPacks = () => {
    const q = new URLSearchParams(params.toString());
    q.delete("variantId");
    router.replace(`${pathname}${q.toString() ? `?${q}` : ""}`);
  };
  const fmt = (v) => formatQty(v, locale);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
      {variantId && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-tint px-4 py-2 text-sm">
          <span className="font-semibold text-primary">
            {t("inventory.historyList.packFilter")}
            {list[0] && `: ${list[0].product.name} · ${list[0].variant.name}`}
          </span>
          <Button size="sm" variant="ghost" onClick={showAllPacks}>
            {t("inventory.historyList.showAll")}
          </Button>
        </div>
      )}
      <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
        {!variantId && (
          <label className="relative min-w-0 flex-1 lg:min-w-56">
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
        )}
        <CollapsibleFilters>
        <select aria-label={t("inventory.historyList.allTypes")} value={filters.type} onChange={setFilter("type")} className={`${controlClass} border-border lg:w-40`}>
          <option value="">{t("inventory.historyList.allTypes")}</option>
          {MOVEMENT_TYPES.map((k) => (
            <option key={k} value={k}>
              {t(`inventory.adjustForm.types.${k}`)}
            </option>
          ))}
        </select>
        <select aria-label={t("inventory.historyList.allReasons")} value={filters.reason} onChange={setFilter("reason")} className={`${controlClass} border-border lg:w-48`}>
          <option value="">{t("inventory.historyList.allReasons")}</option>
          {ALL_REASONS.map((r) => (
            <option key={r} value={r}>
              {t(`inventory.reasons.${r}`)}
            </option>
          ))}
        </select>
        <label className="aq-field">
          <span className="aq-field-label">{t("inventory.historyList.from")}</span>
          <input type="date" max={today} value={filters.from} onChange={setFilter("from")} className={`${controlClass} border-border`} />
        </label>
        <label className="aq-field">
          <span className="aq-field-label">{t("inventory.historyList.to")}</span>
          <input type="date" max={today} value={filters.to} onChange={setFilter("to")} className={`${controlClass} border-border`} />
        </label>
        </CollapsibleFilters>
      </div>

      {movements.error && (
        <div className="p-4">
          <ErrorBanner error={movements.error} onRetry={() => movements.refetch()} />
        </div>
      )}

      {movements.isPending ? (
        <SkeletonRows />
      ) : list.length === 0 && !movements.error ? (
        <EmptyState icon="history" title={t("inventory.historyList.emptyTitle")} message={t("inventory.historyList.emptyMessage")} />
      ) : (
        <div className={`overflow-x-auto ${movements.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-border bg-surface-muted">
              <tr>
                {["colDate", "colProduct", "colChange", "colStock", "colReason", "colUser"].map((k) => (
                  <th
                    key={k}
                    scope="col"
                    className={`whitespace-nowrap px-4 py-3 text-xs font-semibold text-muted ${["colChange", "colStock"].includes(k) ? "text-right" : "text-left"}`}
                  >
                    {t(`inventory.historyList.${k}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map((m) => (
                <tr key={m.id}>
                  <td className="whitespace-nowrap px-4 py-3">
                    {formatDate(m.movementDate, locale)}
                    <span className="block text-[11px] text-muted">
                      {t("inventory.historyList.entered", { date: formatDate(m.createdAt, locale, true) })}
                    </span>
                  </td>
                  <td className="max-w-64 px-4 py-3">
                    <span className="block truncate font-semibold">{m.product.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {m.variant.name} · <span className="font-mono">{m.variant.sku}</span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Badge tone={TYPE_TONE[m.type]}>{t(`inventory.adjustForm.types.${m.type}`)}</Badge>
                    <span
                      className={`mt-1 block font-mono font-semibold tabular-nums ${
                        m.quantityChange > 0 ? "text-success" : m.quantityChange < 0 ? "text-danger" : "text-muted"
                      }`}
                    >
                      {m.quantityChange > 0 ? "+" : ""}
                      {fmt(m.quantityChange)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-muted">
                    {fmt(m.quantityBefore)} → <strong className="text-text">{fmt(m.quantityAfter)}</strong>
                  </td>
                  <td className="max-w-64 px-4 py-3">
                    <span className="block font-medium">{t(`inventory.reasons.${m.reason}`)}</span>
                    {m.batch && (
                      <span className="block truncate text-xs text-muted">
                        {t("inventory.batches.batch")}: <span className="font-mono">{m.batch.batchNumber}</span>
                      </span>
                    )}
                    {m.note && <span className="block truncate text-xs text-muted" title={m.note}>{m.note}</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs">{m.user?.name || t("inventory.historyList.system")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination pagination={movements.data?.pagination} onPageChange={setPage} disabled={movements.isPlaceholderData} />
    </section>
  );
}
