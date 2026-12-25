"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useInvoices } from "../hooks/useInvoiceQueries";
import { INVOICE_STATUSES, STATUS_TONE, SUPPLY_TYPES } from "../config/invoiceOptions";
import { invoiceHref } from "../config/navigation";
import InvoiceActions from "./InvoiceActions";

const PAGE_SIZE = 20;
const EMPTY = { status: "", supplyType: "", from: "", to: "", shopId: "" };

// Invoice itihaas: khoj (bill/order no., naam, mobile), status, CGST/IGST, tareekh, shop (platform)
// + chalu bills ka jod (taxable, GST, kul). Har line se seedha PDF.
export default function InvoicesManager() {
  const { t, locale } = useI18n();
  const { user: me } = useAuth();
  const isCustomer = me.role.scope === "self";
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

  const invoices = useInvoices({ search, ...filters, page, limit: PAGE_SIZE });
  const list = invoices.data?.invoices || [];
  const summary = invoices.data?.summary;
  const hasFilters = Boolean(search || Object.values(filters).some(Boolean));
  const today = new Date().toISOString().slice(0, 10);
  const money = (v) => formatMoney(v, locale);

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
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
      <PageHeader title={t(isCustomer ? "invoices.titleMine" : "invoices.title")} description={t(isCustomer ? "invoices.descriptionMine" : "invoices.description")} />

      {!isCustomer && summary && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={t("invoices.summary.count")} value={summary.count} />
          <Stat label={t("invoices.summary.taxable")} value={money(summary.taxable)} />
          <Stat label={t("invoices.summary.gst")} value={money(summary.gst)} />
          <Stat label={t("invoices.summary.total")} value={money(summary.total)} />
        </dl>
      )}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t(isCustomer ? "invoices.searchMine" : "invoices.searchPlaceholder")}
              className={`${controlClass} border-border pl-10`}
            />
          </label>
          <CollapsibleFilters>
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          {select("status", t("invoices.allStatuses"), INVOICE_STATUSES.map((s) => ({ value: s, label: t(`invoices.status.${s}`) })))}
          {!isCustomer && select("supplyType", t("invoices.allSupply"), SUPPLY_TYPES.map((s) => ({ value: s, label: t(`invoices.supply.${s}`) })))}
          <label className="aq-field">
            <span className="aq-field-label">{t("orders.from")}</span>
            <input type="date" max={today} value={filters.from} onChange={(e) => setFilter("from")(e.target.value)} className={`${controlClass} border-border`} />
          </label>
          <label className="aq-field">
            <span className="aq-field-label">{t("orders.to")}</span>
            <input type="date" max={today} value={filters.to} onChange={(e) => setFilter("to")(e.target.value)} className={`${controlClass} border-border`} />
          </label>
          </CollapsibleFilters>
        </div>

        {invoices.error && (
          <div className="p-4">
            <ErrorBanner error={invoices.error} onRetry={() => invoices.refetch()} />
          </div>
        )}

        {invoices.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !invoices.error ? (
          <EmptyState
            icon="fileText"
            title={t("invoices.emptyTitle")}
            message={hasFilters ? t("invoices.emptyFiltered") : t("invoices.emptyMessage")}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("invoices.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <ul aria-busy={invoices.isFetching} className={`divide-y divide-border ${invoices.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((inv) => (
              <li key={inv.id} className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:gap-4">
                <Link href={invoiceHref.details(inv.id)} className="min-w-0 flex-1 rounded-theme hover:bg-surface-muted/40">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold">{inv.invoiceNumber}</span>
                    <Badge tone={STATUS_TONE[inv.status]}>{t(`invoices.status.${inv.status}`)}</Badge>
                    <Badge tone="neutral">{t(`invoices.supplyShort.${inv.supplyType}`)}</Badge>
                  </p>
                  <p className="truncate text-sm font-medium">
                    {inv.buyerName}
                    {!isCustomer && inv.buyerPhone && <span className="font-mono text-xs text-muted"> · {inv.buyerPhone}</span>}
                    {(isCustomer || isPlatform) && inv.shop && <span className="text-xs text-muted"> · {inv.shop.name}</span>}
                  </p>
                  <p className="text-xs text-muted">
                    {formatDate(inv.invoiceDate, locale)} · {t("invoices.forOrder", { number: inv.order.orderNumber })} · GST {money(inv.gstTotal)}
                  </p>
                </Link>
                <div className="flex items-center justify-between gap-3 md:justify-end">
                  <span className={`font-mono text-sm font-semibold tabular-nums ${inv.status === "CANCELLED" ? "text-muted line-through" : ""}`}>{money(inv.grandTotal)}</span>
                  <InvoiceActions invoice={inv} size="sm" />
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={invoices.data?.pagination} onPageChange={setPage} disabled={invoices.isPlaceholderData} />
      </section>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 font-heading text-lg font-bold tabular-nums">{value}</dd>
    </div>
  );
}
