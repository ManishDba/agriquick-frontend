"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Badge, Button, CollapsibleFilters, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SegmentedControl, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useReturnSettings, useReturns } from "../hooks/useReturnQueries";
import { REFUND_STATUSES, REFUND_TONE } from "../config/returnOptions";
import { returnHref } from "../config/navigation";
import { Notice } from "./parts";

const EMPTY = { refundStatus: "", from: "", to: "", shopId: "" };

/** Wapsi ka itihaas: grahak se / supplier ko (?type=), khoj, refund ki haalat, tareekh, shop (platform) */
export default function ReturnsManager() {
  const type = useSearchParams().get("type") === "purchases" ? "purchases" : "sales";
  return <ReturnsList key={type} type={type} />;
}

function ReturnsList({ type }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { user: me, can } = useAuth();
  const isPlatform = me.role.scope === "platform";
  const sales = type === "sales";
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

  const query = useReturns(type, { search, ...filters, page, limit: 20 });
  const settings = useReturnSettings(null, { enabled: !isPlatform });
  const off = settings.data && !settings.data[sales ? "salesEnabled" : "purchaseEnabled"];
  const list = query.data?.returns || [];
  const hasFilters = Boolean(search || Object.values(filters).some(Boolean));
  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setFilters(EMPTY);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("returns.title")}
        description={t("returns.description")}
        actions={
          can("return.manage") &&
          !off && (
            <Link href={returnHref.create(type)} className="inline-flex min-h-11 items-center gap-2 rounded-theme bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground">
              <Icon name="plus" />
              {t("returns.add")}
            </Link>
          )
        }
      />
      <SegmentedControl
        label={t("returns.title")}
        value={type}
        onChange={(v) => router.replace(returnHref.list(v))}
        className="flex w-full sm:inline-flex sm:w-auto [&>button]:flex-1"
        options={[
          { value: "sales", label: t("returns.sales.tab"), icon: "user" },
          { value: "purchases", label: t("returns.purchases.tab"), icon: "truck" },
        ]}
      />
      {off && (
        <Notice tone="warning">
          {t(sales ? "errors.SALES_RETURN_OFF" : "errors.PURCHASE_RETURN_OFF")}{" "}
          <Link href={`/dashboard/shops/details?id=${me.shopId}`} className="font-semibold text-primary hover:underline">
            {t("returns.rules.open")}
          </Link>
        </Notice>
      )}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t(`returns.${type}.searchPlaceholder`)} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters>
            {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
            {sales && (
              <select aria-label={t("returns.allRefunds")} value={filters.refundStatus} onChange={(e) => setFilter("refundStatus")(e.target.value)} className={`${controlClass} border-border lg:w-48`}>
                <option value="">{t("returns.allRefunds")}</option>
                {REFUND_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`returns.refundStatus.${s}`)}
                  </option>
                ))}
              </select>
            )}
            {["from", "to"].map((key) => (
              <label key={key} className="aq-field">
                <span className="aq-field-label">{t(`returns.${key}`)}</span>
                <input type="date" value={filters[key]} onChange={(e) => setFilter(key)(e.target.value)} className={`${controlClass} border-border`} />
              </label>
            ))}
          </CollapsibleFilters>
        </div>
        {query.error && (
          <div className="p-4">
            <ErrorBanner error={query.error} onRetry={() => query.refetch()} />
          </div>
        )}
        {query.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !query.error ? (
          <EmptyState
            icon="undo"
            title={t("returns.emptyTitle")}
            message={t(hasFilters ? "returns.emptyFilter" : `returns.${type}.emptyStart`)}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clear}>
                  {t("returns.clear")}
                </Button>
              )
            }
          />
        ) : (
          <>
            {query.data?.summary && (
              <p className="flex justify-between gap-3 border-b border-border px-4 py-2.5 text-sm text-muted">
                <span>{t("returns.count", { count: query.data.summary.count })}</span>
                <span className="font-mono font-semibold tabular-nums text-text">{formatMoney(query.data.summary.amount, locale)}</span>
              </p>
            )}
            <ul aria-busy={query.isFetching} className={`divide-y divide-border ${query.isPlaceholderData ? "opacity-60" : ""}`}>
              {list.map((r) => (
                <li key={r.id}>
                  <ReturnRow type={type} record={r} showShop={isPlatform} />
                </li>
              ))}
            </ul>
          </>
        )}
        <Pagination pagination={query.data?.pagination} onPageChange={setPage} disabled={query.isPlaceholderData} />
      </section>
    </div>
  );
}

export function ReturnRow({ type, record: r, showShop = false }) {
  const { t, locale } = useI18n();
  return (
    <Link href={returnHref.details(type, r.id)} className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-muted/40">
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold">{r.number}</span>
          {type === "sales" && <Badge tone={REFUND_TONE[r.refundStatus]}>{t(`returns.refundStatus.${r.refundStatus}`)}</Badge>}
        </span>
        <span className="block truncate text-sm font-medium">{type === "sales" ? r.customer.name : r.supplier.name}</span>
        <span className="block truncate text-xs text-muted">
          {[formatDate(r.returnDate, locale), type === "sales" ? r.invoice.number : r.purchase.number, showShop && r.shop.name].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">{formatMoney(r.totalAmount, locale)}</span>
    </Link>
  );
}
