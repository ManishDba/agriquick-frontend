"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SearchSelect, SkeletonRows, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { isFeatureEnabled } from "@/config/features";
import { useKhataCustomers } from "@/modules/khata";
import { khataHref } from "@/modules/khata/config/navigation";
import { orderHref } from "@/modules/orders/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useHistory, usePdf } from "../hooks/useCollectionsQueries";
import { HISTORY_METHODS, HISTORY_SOURCES, HISTORY_STATUSES, STATUS_TONE } from "../config/collectionsOptions";

const PAGE_SIZE = 20;
const EMPTY = { status: "", method: "", source: "", from: "", to: "", shopId: "" };

// Payment history: order payments / refunds + khata wasooli ek jagah (sirf padhna).
// Filters: khoj, customer (dropdown), method, status, source, tareekh, shop (platform). PDF report + receipts.
export default function HistoryPage() {
  const { t, locale } = useI18n();
  const { user: me, can } = useAuth();
  const notify = useNotify();
  const isCustomer = me.role.scope === "self";
  const isPlatform = me.role.scope === "platform";
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [customer, setCustomer] = useState(null);
  const [page, setPage] = useState(1);
  const pdf = usePdf();

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const params = { search, ...filters, customerId: customer?.value || "" };
  const history = useHistory({ ...params, page, limit: PAGE_SIZE });
  const list = history.data?.history || [];
  const s = history.data?.summary;
  const money = (v) => formatMoney(v, locale);
  const today = new Date().toISOString().slice(0, 10);
  const hasFilters = Boolean(search || customer || Object.values(filters).some(Boolean));

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setFilters(EMPTY);
    setCustomer(null);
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
  const report = (mode) => pdf.mutate({ kind: "report", params, mode }, { onError: (err) => notify.error(err) });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(isCustomer ? "collections.history.titleMine" : "collections.history.title")}
        description={t(isCustomer ? "collections.history.descriptionMine" : "collections.history.description")}
        actions={
          <>
            <Button size="sm" variant="secondary" icon="printer" loading={pdf.isPending && pdf.variables?.mode === "print" && pdf.variables?.kind === "report"} onClick={() => report("print")}>
              {t("collections.history.printReport")}
            </Button>
            <Button size="sm" icon="download" loading={pdf.isPending && pdf.variables?.mode === "download" && pdf.variables?.kind === "report"} onClick={() => report("download")}>
              {t("collections.history.downloadReport")}
            </Button>
          </>
        }
      />

      {s && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon="wallet" label={t(isCustomer ? "collections.summary.paidMine" : "collections.summary.collected")} value={money(s.collected.amount)} sub={t("collections.summary.count", { count: s.collected.count })} />
          <Stat icon="book" label={t("collections.summary.udhaar")} value={money(s.udhaar.amount)} sub={t("collections.summary.count", { count: s.udhaar.count })} />
          <Stat icon="received" label={t("collections.summary.refunded")} value={money(s.refunded.amount)} sub={t("collections.summary.count", { count: s.refunded.count })} />
          <Stat icon="alert" label={t("collections.summary.failedPending")} value={money(s.failed.amount + s.pending.amount)} sub={t("collections.summary.failedPendingSub", { failed: s.failed.count, pending: s.pending.count })} />
        </dl>
      )}

      <section className="overflow-visible rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("collections.history.search")} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters>
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          {!isCustomer && isFeatureEnabled("khata") && can("khata.manage") && (!isPlatform || filters.shopId) && (
            <div className="lg:w-64">
              <CustomerFilter shopId={isPlatform ? filters.shopId : ""} value={customer} onChange={(c) => { setCustomer(c); setPage(1); }} />
            </div>
          )}
          {select("status", t("collections.history.allStatuses"), HISTORY_STATUSES.map((v) => ({ value: v, label: t(`collections.status.${v}`) })))}
          {select("method", t("collections.history.allMethods"), HISTORY_METHODS.map((v) => ({ value: v, label: t(`collections.method.${v}`) })))}
          {select("source", t("collections.history.allSources"), HISTORY_SOURCES.map((v) => ({ value: v, label: t(`collections.source.${v}`) })))}
          {["from", "to"].map((k) => (
            <label key={k} className="aq-field">
              <span className="aq-field-label">{t(`orders.${k}`)}</span>
              <input type="date" max={today} value={filters[k]} onChange={(e) => setFilter(k)(e.target.value)} className={`${controlClass} border-border`} />
            </label>
          ))}
          </CollapsibleFilters>
        </div>

        {history.error && (
          <div className="p-4">
            <ErrorBanner error={history.error} onRetry={() => history.refetch()} />
          </div>
        )}
        {history.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !history.error ? (
          <EmptyState
            icon="history"
            title={t("collections.history.emptyTitle")}
            message={hasFilters ? t("collections.history.emptyFiltered") : t("collections.history.emptyMessage")}
            action={hasFilters && <Button size="sm" variant="secondary" onClick={clear}>{t("collections.clearFilters")}</Button>}
          />
        ) : (
          <ul aria-busy={history.isFetching} className={`divide-y divide-border ${history.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((h) => (
              <li key={`${h.source}-${h.id}`} className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold">{h.ref}</span>
                    <Badge tone={STATUS_TONE[h.status]}>{t(`collections.status.${h.status}`)}</Badge>
                    <Badge tone="neutral">{t(`collections.method.${h.method}`)}</Badge>
                  </p>
                  <p className="truncate text-sm">
                    {!isCustomer && <span className="font-medium">{h.partyName}</span>}
                    {!isCustomer && h.partyPhone && <span className="font-mono text-xs text-muted"> · {h.partyPhone}</span>}
                    {isCustomer && <span className="text-muted">{h.shop.name}</span>}
                    {" · "}
                    {h.order ? (
                      <Link href={orderHref.details(h.order.id)} className="font-semibold text-primary hover:underline">
                        #{h.order.orderNumber}
                      </Link>
                    ) : (
                      <Link href={khataHref.account(h.accountId)} className="font-semibold text-primary hover:underline">
                        {t("collections.source.khata")}
                      </Link>
                    )}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {formatDate(h.at, locale, true)}
                    {h.transactionId && <span className="font-mono"> · {h.transactionId}</span>}
                    {h.note && h.status !== "PAID" && <span> · {h.note}</span>}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 md:justify-end">
                  <span className={`font-mono text-sm font-semibold tabular-nums ${h.kind === "refund" ? "text-danger" : ""} ${["FAILED", "REVERSED"].includes(h.status) ? "text-muted line-through" : ""}`}>
                    {h.kind === "refund" ? "− " : ""}
                    {money(h.amount)}
                  </span>
                  {h.receipt && <ReceiptButtons item={h} pdf={pdf} />}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={history.data?.pagination} onPageChange={setPage} disabled={history.isPlaceholderData} />
      </section>
    </div>
  );
}

function ReceiptButtons({ item, pdf }) {
  const { t } = useI18n();
  const notify = useNotify();
  const busy = (mode) => pdf.isPending && pdf.variables?.item === item && pdf.variables?.mode === mode;
  const run = (mode) => pdf.mutate({ kind: "receipt", item, mode }, { onError: (err) => notify.error(err) });
  return (
    <span className="inline-flex gap-1">
      <Button size="icon" variant="ghost" icon="printer" aria-label={t("payments.receipt.print", { number: item.ref })} title={t("payments.receipt.print", { number: item.ref })} loading={busy("print")} onClick={() => run("print")} />
      <Button size="icon" variant="ghost" icon="download" aria-label={t("payments.receipt.download", { number: item.ref })} title={t("payments.receipt.download", { number: item.ref })} loading={busy("download")} onClick={() => run("download")} />
    </span>
  );
}

/** Customer ka dropdown (khata ka hi customer search reuse) */
function CustomerFilter({ shopId, value, onChange }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);
  const customers = useKhataCustomers({ search, shopId });
  const options = (customers.data || []).map((c) => ({ value: c.id, label: c.name, description: [c.phone, c.village].filter(Boolean).join(" · ") }));
  return (
    <SearchSelect
      label={t("collections.history.customer")}
      query={query}
      onQueryChange={setQuery}
      options={options}
      loading={customers.isFetching}
      selected={value}
      onSelect={onChange}
      onClear={() => onChange(null)}
      placeholder={t("collections.history.customerPlaceholder")}
      emptyText={t("khata.form.noCustomerMatch")}
    />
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
