"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useSuppliers } from "@/modules/suppliers";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { usePurchases } from "../hooks/usePurchaseQueries";
import { PAYMENT_STATUSES, PAYMENT_TONE, PO_STATUSES, STATUS_TONE } from "../config/purchaseOptions";
import { purchaseHref } from "../config/navigation";

const PAGE_SIZE = 20;
const EMPTY = { status: "", paymentStatus: "", supplierId: "", from: "", to: "", shopId: "" };

// Purchase orders: khoj (PO/supplier/bill), status, payment, supplier, tareekh, shop (platform), pagination.
export default function PurchasesManager() {
  const { t, locale } = useI18n();
  const { user: me, can } = useAuth();
  const isPlatform = me.role.scope === "platform";
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const purchases = usePurchases({ search, ...filters, page, limit: PAGE_SIZE });
  const suppliers = useSuppliers(
    { status: "", limit: 100, shopId: isPlatform ? filters.shopId : "" },
    { enabled: !isPlatform || Boolean(filters.shopId) }
  );
  const list = purchases.data?.purchases || [];
  const hasFilters = Boolean(search || Object.values(filters).some(Boolean));
  const today = new Date().toISOString().slice(0, 10);

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value, ...(key === "shopId" ? { supplierId: "" } : {}) }));
    setPage(1);
  };
  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setFilters(EMPTY);
    setPage(1);
  };
  const select = (key, allLabel, options) => (
    <select aria-label={allLabel} value={filters[key]} onChange={(e) => setFilter(key)(e.target.value)} className={`${controlClass} border-border lg:w-44`}>
      <option value="">{allLabel}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("purchases.title")}
        description={t("purchases.description")}
        actions={
          can("purchase.manage") && (
            <Link
              href={purchaseHref.create}
              className="inline-flex items-center gap-2 rounded-theme bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
            >
              <Icon name="plus" />
              {t("purchases.add")}
            </Link>
          )
        }
      />

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("purchases.searchPlaceholder")}
              className={`${controlClass} border-border pl-10`}
            />
          </label>
          <CollapsibleFilters>
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          {select("status", t("purchases.allStatuses"), PO_STATUSES.map((s) => ({ value: s, label: t(`purchases.status.${s}`) })))}
          {select("paymentStatus", t("purchases.allPayments"), PAYMENT_STATUSES.map((s) => ({ value: s, label: t(`purchases.payment.${s}`) })))}
          {(!isPlatform || filters.shopId) &&
            select("supplierId", t("purchases.allSuppliers"), (suppliers.data?.suppliers || []).map((s) => ({ value: String(s.id), label: s.name })))}
          <label className="aq-field">
            <span className="aq-field-label">{t("purchases.from")}</span>
            <input type="date" max={today} value={filters.from} onChange={(e) => setFilter("from")(e.target.value)} className={`${controlClass} border-border`} />
          </label>
          <label className="aq-field">
            <span className="aq-field-label">{t("purchases.to")}</span>
            <input type="date" max={today} value={filters.to} onChange={(e) => setFilter("to")(e.target.value)} className={`${controlClass} border-border`} />
          </label>
          </CollapsibleFilters>
        </div>

        {purchases.error && (
          <div className="p-4">
            <ErrorBanner error={purchases.error} onRetry={() => purchases.refetch()} />
          </div>
        )}

        {purchases.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !purchases.error ? (
          <EmptyState
            icon="cart"
            title={t("purchases.emptyTitle")}
            message={hasFilters ? t("purchases.emptyMessage") : t("purchases.emptyStart")}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("purchases.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <ul aria-busy={purchases.isFetching} className={`divide-y divide-border ${purchases.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((p) => {
              const pct = p.orderedQty > 0 ? Math.min(100, Math.round((p.receivedQty / p.orderedQty) * 100)) : 0;
              return (
                <li key={p.id}>
                  <Link href={purchaseHref.details(p.id)} className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-surface-muted/40 md:flex-row md:items-center md:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold">{p.poNumber}</span>
                        <Badge tone={STATUS_TONE[p.status]}>{t(`purchases.status.${p.status}`)}</Badge>
                        {p.status !== "DRAFT" && p.status !== "CANCELLED" && (
                          <Badge tone={PAYMENT_TONE[p.paymentStatus]}>{t(`purchases.payment.${p.paymentStatus}`)}</Badge>
                        )}
                      </p>
                      <p className="truncate text-sm font-medium">{p.supplier?.name}</p>
                      <p className="truncate text-xs text-muted">
                        {formatDate(p.purchaseDate, locale)} · {t("purchases.itemsCount", { count: p.itemCount })}
                        {p.supplierInvoiceNo && <span className="font-mono"> · {p.supplierInvoiceNo}</span>}
                        {isPlatform && p.shop && ` · ${p.shop.name}`}
                      </p>
                    </div>
                    <div className="w-full md:w-40">
                      <div className="flex justify-between text-xs text-muted">
                        <span>{t("purchases.colReceived")}</span>
                        <span className="font-mono">
                          {formatQty(p.receivedQty, locale)}/{formatQty(p.orderedQty, locale)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
                        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums md:w-32 md:text-right">{formatMoney(p.grandTotal, locale)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination pagination={purchases.data?.pagination} onPageChange={setPage} disabled={purchases.isPlaceholderData} />
      </section>
    </div>
  );
}
