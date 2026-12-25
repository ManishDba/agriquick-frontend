"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { orderHref } from "@/modules/orders/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { usePayments } from "../hooks/usePaymentQueries";
import { PAYMENT_METHODS, RECORD_STATUSES, RECORD_TONE, RECORD_TYPES } from "../config/paymentOptions";
import ReceiptButtons from "./ReceiptButtons";

const PAGE_SIZE = 20;
const EMPTY = { type: "", method: "", status: "", from: "", to: "", shopId: "" };

// Transaction history: jod ke cards (online/UPI, cash, baaki, fail/refund), khoj (PAY no., txn id, order, naam),
// type, method, status, tareekh, shop (platform); har line se receipt.
export default function PaymentsManager() {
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

  const payments = usePayments({ search, ...filters, page, limit: PAGE_SIZE });
  const list = payments.data?.payments || [];
  const s = payments.data?.summary;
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
    <select aria-label={allLabel} value={filters[key]} onChange={(e) => setFilter(key)(e.target.value)} className={`${controlClass} border-border lg:w-40`}>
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
      <PageHeader title={t(isCustomer ? "payments.titleMine" : "payments.title")} description={t(isCustomer ? "payments.descriptionMine" : "payments.description")} />

      {s && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon="globe" label={t("payments.summary.online")} value={money(s.byMethod.ONLINE + s.byMethod.UPI + s.byMethod.CARD + s.byMethod.BANK_TRANSFER)} />
          <Stat
            icon="wallet"
            label={t("payments.summary.cash")}
            value={money(s.byMethod.CASH)}
            sub={s.byMethod.UDHAAR > 0 ? t("payments.summary.udhaar", { amount: money(s.byMethod.UDHAAR) }) : null}
          />
          <Stat
            icon="receipt"
            label={t(isCustomer ? "payments.summary.dueMine" : "payments.summary.due")}
            value={money(s.outstanding.amount)}
            sub={t("payments.summary.dueOrders", { count: s.outstanding.count })}
          />
          <Stat
            icon="alert"
            label={t("payments.summary.failedRefunded")}
            value={money(s.refunded.amount)}
            sub={t("payments.summary.failedCount", { failed: s.failed.count, refunded: s.refunded.count })}
          />
        </dl>
      )}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("payments.searchPlaceholder")} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters>
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          {select(
            "type",
            t("payments.allTypes"),
            RECORD_TYPES.map((v) => ({ value: v, label: t(`payments.type.${v}`) })),
          )}
          {select(
            "method",
            t("payments.allMethods"),
            PAYMENT_METHODS.map((v) => ({ value: v, label: t(`payments.method.${v}`) })),
          )}
          {select(
            "status",
            t("payments.allStatuses"),
            RECORD_STATUSES.map((v) => ({ value: v, label: t(`payments.status.payment.${v}`) })),
          )}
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

        {payments.error && (
          <div className="p-4">
            <ErrorBanner error={payments.error} onRetry={() => payments.refetch()} />
          </div>
        )}

        {payments.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !payments.error ? (
          <EmptyState
            icon="wallet"
            title={t("payments.emptyTitle")}
            message={hasFilters ? t("payments.emptyFiltered") : t("payments.emptyMessage")}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("payments.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <ul aria-busy={payments.isFetching} className={`divide-y divide-border ${payments.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((p) => (
              <li key={p.id} className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold">{p.number}</span>
                    <Badge tone={RECORD_TONE[p.status]}>{t(`payments.status.${p.type}.${p.status}`)}</Badge>
                    {p.type === "refund" && <Badge tone="neutral">{t("payments.type.refund")}</Badge>}
                  </p>
                  <p className="truncate text-sm">
                    <Link href={orderHref.details(p.order.id)} className="font-semibold text-primary hover:underline">
                      #{p.order.orderNumber}
                    </Link>
                    {!isCustomer && p.customer?.name && <span> · {p.customer.name}</span>}
                    {(isCustomer || isPlatform) && p.shop && <span className="text-muted"> · {p.shop.name}</span>}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {formatDate(p.completedAt || p.createdAt, locale, true)} · {t(`payments.method.${p.method}`)}
                    {p.transactionId && <span className="font-mono"> · {p.transactionId}</span>}
                    {p.failureReason && p.status === "FAILED" && <span className="text-danger"> · {p.failureReason}</span>}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 md:justify-end">
                  <span className={`font-mono text-sm font-semibold tabular-nums ${p.type === "refund" ? "text-danger" : ""} ${p.status === "FAILED" ? "text-muted line-through" : ""}`}>
                    {p.type === "refund" ? "− " : ""}
                    {money(p.amount)}
                  </span>
                  <ReceiptButtons payment={p} />
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={payments.data?.pagination} onPageChange={setPage} disabled={payments.isPlaceholderData} />
      </section>
    </div>
  );
}

function Stat({ icon, label, value, sub }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
        <Icon name={icon} size={14} />
        {label}
      </dt>
      <dd className="mt-1 font-heading text-lg font-bold tabular-nums">{value}</dd>
      {sub && <dd className="text-xs text-muted">{sub}</dd>}
    </div>
  );
}
