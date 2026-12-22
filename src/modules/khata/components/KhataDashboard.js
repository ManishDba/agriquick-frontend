"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useKhataAccounts, useKhataSummary } from "../hooks/useKhataQueries";
import { ACCOUNT_SORTS, BALANCE_FILTERS, BALANCE_TONE } from "../config/khataOptions";
import { khataHref } from "../config/navigation";
import { AccountFormDialog } from "./KhataDialogs";
import KhataChart from "./KhataChart";

const PAGE_SIZE = 20;
const EMPTY = { village: "", filter: "", sort: "balance_desc", shopId: "" };

/** Khate ki haalat ka badge (overdue: kitne din) */
export function BalanceBadge({ balance }) {
  const { t } = useI18n();
  return (
    <Badge tone={BALANCE_TONE[balance.status]}>
      {balance.status === "overdue" ? t("khata.status.overdueDays", { days: balance.overdueDays }) : t(`khata.status.${balance.status}`)}
    </Badge>
  );
}

// Khata dashboard: shop -> jod ke cards, mahine ka chart, sabse zyada baaki, khata list (gaon, haalat, sorting).
// Customer -> apne khate (har shop ka) cards mein.
export default function KhataDashboard() {
  const { t } = useI18n();
  const { user: me, can } = useAuth();
  const isCustomer = me.role.scope === "self";
  const isPlatform = me.role.scope === "platform";
  const [shopId, setShopId] = useState("");
  const [creating, setCreating] = useState(false);
  const summary = useKhataSummary({ shopId: isPlatform ? shopId : "" });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(isCustomer ? "khata.titleMine" : "khata.title")}
        description={t(isCustomer ? "khata.descriptionMine" : "khata.description")}
        actions={
          can("khata.manage") && (
            <Button icon="plus" onClick={() => setCreating(true)}>
              {t("khata.add")}
            </Button>
          )
        }
      />
      {isPlatform && (
        <div className="max-w-xs">
          <ShopFilterSelect value={shopId} onChange={setShopId} />
        </div>
      )}
      {summary.error && <ErrorBanner error={summary.error} onRetry={() => summary.refetch()} />}
      {summary.data && <SummaryCards s={summary.data} customer={isCustomer} />}
      {isCustomer ? (
        <CustomerAccounts />
      ) : (
        <>
          {summary.data && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <KhataChart monthly={summary.data.monthly} />
              </div>
              <TopOutstanding list={summary.data.topOutstanding} />
            </div>
          )}
          <AccountsList shopId={isPlatform ? shopId : ""} showShop={isPlatform} />
        </>
      )}
      {creating && <AccountFormDialog onClose={() => setCreating(false)} />}
    </div>
  );
}

function SummaryCards({ s, customer }) {
  const { t, locale } = useI18n();
  const money = (v) => formatMoney(v, locale);
  const cards = customer
    ? [
        { icon: "receipt", label: t("khata.summary.outstandingMine"), value: money(s.totals.outstanding), tone: s.totals.outstanding > 0 ? "text-danger" : "" },
        { icon: "alert", label: t("khata.summary.overdue"), value: money(s.totals.overdue), sub: t("khata.summary.overdueSub", { count: s.counts.overdue }) },
        { icon: "wallet", label: t("khata.summary.paidMine"), value: money(s.totals.received) },
        { icon: "badgeCheck", label: t("khata.summary.advance"), value: money(s.totals.advance) },
      ]
    : [
        { icon: "book", label: t("khata.summary.udhar"), value: money(s.totals.udhar) },
        { icon: "wallet", label: t("khata.summary.received"), value: money(s.totals.received), sub: t("khata.summary.recovery", { rate: s.totals.recoveryRate }) },
        { icon: "receipt", label: t("khata.summary.outstanding"), value: money(s.totals.outstanding), sub: t("khata.summary.dueSub", { count: s.counts.due }), tone: "text-danger" },
        { icon: "alert", label: t("khata.summary.overdue"), value: money(s.totals.overdue), sub: t("khata.summary.overdueSub", { count: s.counts.overdue }) },
        { icon: "rupee", label: t("khata.summary.today"), value: money(s.today.amount), sub: t("khata.summary.todaySub", { count: s.today.count }) },
        { icon: "badgeCheck", label: t("khata.summary.advance"), value: money(s.totals.advance), sub: t("khata.summary.advanceSub", { count: s.counts.advance }) },
      ];
  return (
    <dl className={`grid grid-cols-2 gap-3 ${customer ? "lg:grid-cols-4" : "lg:grid-cols-3 xl:grid-cols-6"}`}>
      {cards.map((c) => (
        <div key={c.label} className="rounded-card border border-border bg-surface p-4 shadow-card">
          <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            <Icon name={c.icon} size={14} />
            {c.label}
          </dt>
          <dd className={`mt-1 font-heading text-lg font-bold tabular-nums ${c.tone || ""}`}>{c.value}</dd>
          {c.sub && <dd className="text-xs text-muted">{c.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}

function TopOutstanding({ list }) {
  const { t, locale } = useI18n();
  return (
    <section className="rounded-card border border-border bg-surface p-5 shadow-card">
      <h2 className="font-heading text-lg font-semibold sm:text-base">{t("khata.top.title")}</h2>
      {list.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{t("khata.top.empty")}</p>
      ) : (
        <ol className="mt-3 divide-y divide-border">
          {list.map((a) => (
            <li key={a.id}>
              <Link href={khataHref.account(a.id)} className="flex items-center justify-between gap-3 py-2 hover:text-primary">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{a.name}</span>
                  {a.village && <span className="block truncate text-xs text-muted">{a.village}</span>}
                </span>
                <span className={`font-mono text-sm font-semibold tabular-nums ${a.status === "overdue" ? "text-danger" : ""}`}>{formatMoney(a.outstanding, locale)}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AccountsList({ shopId, showShop }) {
  const { t, locale } = useI18n();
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

  const accounts = useKhataAccounts({ search, ...filters, shopId, page, limit: PAGE_SIZE });
  const list = accounts.data?.accounts || [];
  const villages = accounts.data?.villages || [];
  const hasFilters = Boolean(search || filters.village || filters.filter);
  const money = (v) => formatMoney(v, locale);
  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setFilters(EMPTY);
    setPage(1);
  };

  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card" aria-labelledby="khata-list-title">
      <h2 id="khata-list-title" className="px-4 pt-4 font-heading text-lg font-semibold sm:text-base">
        {t("khata.list.title")}
      </h2>
      <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{t("common.search")}</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("khata.list.search")} className={`${controlClass} border-border pl-10`} />
        </label>
        <CollapsibleFilters>
        <select aria-label={t("khata.list.allVillages")} value={filters.village} onChange={setFilter("village")} className={`${controlClass} border-border lg:w-44`}>
          <option value="">{t("khata.list.allVillages")}</option>
          {villages.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        <select aria-label={t("khata.list.allStatuses")} value={filters.filter} onChange={setFilter("filter")} className={`${controlClass} border-border lg:w-40`}>
          <option value="">{t("khata.list.allStatuses")}</option>
          {BALANCE_FILTERS.map((f) => (
            <option key={f} value={f}>
              {t(`khata.filter.${f}`)}
            </option>
          ))}
        </select>
        <select aria-label={t("khata.list.sort")} value={filters.sort} onChange={setFilter("sort")} className={`${controlClass} border-border lg:w-48`}>
          {ACCOUNT_SORTS.map((s) => (
            <option key={s} value={s}>
              {t(`khata.sort.${s}`)}
            </option>
          ))}
        </select>
        </CollapsibleFilters>
      </div>

      {accounts.error && (
        <div className="p-4">
          <ErrorBanner error={accounts.error} onRetry={() => accounts.refetch()} />
        </div>
      )}
      {accounts.isPending ? (
        <SkeletonRows />
      ) : list.length === 0 && !accounts.error ? (
        <EmptyState
          icon="book"
          title={t("khata.list.emptyTitle")}
          message={hasFilters ? t("khata.list.emptyFiltered") : t("khata.list.emptyMessage")}
          action={
            hasFilters && (
              <Button size="sm" variant="secondary" onClick={clear}>
                {t("khata.list.clearFilters")}
              </Button>
            )
          }
        />
      ) : (
        <ul aria-busy={accounts.isFetching} className={`divide-y divide-border ${accounts.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
          {list.map((a) => (
            <li key={a.id}>
              <Link href={khataHref.account(a.id)} className="grid grid-cols-2 gap-2 px-4 py-3 transition-colors hover:bg-surface-muted/40 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] md:items-center md:gap-4">
                <div className="col-span-2 min-w-0 md:col-span-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold">{a.name}</span>
                    <BalanceBadge balance={a.balance} />
                    {a.status === "inactive" && <Badge>{t("khata.closed")}</Badge>}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {[a.phone, a.village].filter(Boolean).join(" · ") || "-"}
                    {showShop && a.shop?.name && ` · ${a.shop.name}`}
                  </p>
                </div>
                <Amount label={t("khata.list.udhar")} value={money(a.balance.totalDebit)} />
                <Amount label={t("khata.list.paid")} value={money(a.balance.totalCredit)} />
                <Amount
                  label={a.balance.advance > 0 ? t("khata.balance.advance") : t("khata.list.due")}
                  value={money(a.balance.advance > 0 ? a.balance.advance : a.balance.outstanding)}
                  strong={a.balance.outstanding > 0}
                />
                <p className="text-xs text-muted md:text-right">
                  {a.balance.lastPaymentDate ? t("khata.list.lastPaid", { date: formatDate(a.balance.lastPaymentDate, locale) }) : t("khata.list.noPayment")}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination pagination={accounts.data?.pagination} onPageChange={setPage} disabled={accounts.isPlaceholderData} />
    </section>
  );
}

function Amount({ label, value, strong = false }) {
  return (
    <div className="md:text-right">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className={`font-mono text-sm tabular-nums ${strong ? "font-bold text-danger" : "font-semibold"}`}>{value}</p>
    </div>
  );
}

/** Customer: apne khate (har shop ka ek card) */
function CustomerAccounts() {
  const { t, locale } = useI18n();
  const accounts = useKhataAccounts({ limit: 100 });
  if (accounts.isPending) return <SkeletonRows rows={3} />;
  if (accounts.error) return <ErrorBanner error={accounts.error} onRetry={() => accounts.refetch()} />;
  const list = accounts.data.accounts;
  if (!list.length) {
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState icon="book" title={t("khata.mine.emptyTitle")} message={t("khata.mine.emptyMessage")} />
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {list.map((a) => (
        <Link key={a.id} href={khataHref.account(a.id)} className="rounded-card border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-raised">
          <p className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-semibold">
              <Icon name="store" className="text-primary" />
              {a.shop?.name}
            </span>
            <BalanceBadge balance={a.balance} />
          </p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{t(a.balance.advance > 0 ? "khata.balance.advance" : "khata.balance.outstanding")}</p>
          <p className={`font-heading text-2xl font-bold tabular-nums ${a.balance.outstanding > 0 ? "text-danger" : ""}`}>
            {formatMoney(a.balance.advance > 0 ? a.balance.advance : a.balance.outstanding, locale)}
          </p>
          <p className="mt-1 text-xs text-muted">
            {a.balance.overdue > 0
              ? t("khata.balance.overdueLine", { amount: formatMoney(a.balance.overdue, locale), days: a.balance.overdueDays })
              : a.balance.nextDueDate
                ? t("khata.balance.nextDue", { date: formatDate(a.balance.nextDueDate, locale) })
                : t("khata.balance.nothingDue")}
          </p>
        </Link>
      ))}
    </div>
  );
}
