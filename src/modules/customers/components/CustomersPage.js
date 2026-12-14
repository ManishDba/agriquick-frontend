"use client";

import { useEffect, useState } from "react";
import { EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useReport } from "@/modules/reports/hooks/useReports";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";

// Shop ke customers: kitne order, kitni khareed, kitna diya, kitna baaki (order + udhar), aakhri order.
// Hisaab reports ka "customers" report hi (pichhle ~5 saal) - yahan sirf list / khoj / sorting.
const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const yearsBack = (iso, days) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

export default function CustomersPage() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const isPlatform = user.role.scope === "platform";
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("purchases");
  const [shopId, setShopId] = useState("");
  const [page, setPage] = useState(1);
  const to = todayIst();
  const report = useReport("customers", { from: yearsBack(to, 1825), to, search, sort, shopId: isPlatform ? shopId : "", page, limit: 25 });
  const d = report.data;
  const money = (v) => formatMoney(v, locale);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  return (
    <div className="space-y-5">
      <PageHeader title={t("customers.title")} description={t("customers.description")} />
      {d && (
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["users", "customers", d.totals.customers],
            ["cart", "purchases", money(d.totals.purchases)],
            ["clock", "orderDue", money(d.totals.orderDue)],
            ["book", "udhar", money(d.totals.udharOutstanding)],
          ].map(([icon, key, value]) => (
            <div key={key} className="flex items-center gap-3 rounded-card border border-border bg-surface p-3 shadow-card">
              <Icon name={icon} size={18} className="text-primary" />
              <span>
                <dt className="text-xs font-semibold text-muted">{t(`customers.kpi.${key}`)}</dt>
                <dd className="font-heading text-lg font-bold tabular-nums">{value}</dd>
              </span>
            </div>
          ))}
        </dl>
      )}
      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("reports.searchCustomer")} className={`${controlClass} border-border pl-10`} />
          </label>
          <select aria-label={t("reports.filters.sort")} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className={`${controlClass} border-border lg:w-48`}>
            {["purchases", "orders", "udhar"].map((s) => (
              <option key={s} value={s}>
                {t(`customers.sort.${s}`)}
              </option>
            ))}
          </select>
          {isPlatform && <ShopFilterSelect value={shopId} onChange={(v) => { setShopId(v); setPage(1); }} />}
        </div>
        {report.error && (
          <div className="p-4">
            <ErrorBanner error={report.error} onRetry={() => report.refetch()} />
          </div>
        )}
        {report.isPending ? (
          <SkeletonRows />
        ) : !d?.rows.length ? (
          <EmptyState icon="users" title={t("customers.emptyTitle")} message={t(search ? "customers.emptyFiltered" : "customers.emptyMessage")} />
        ) : (
          <ul className={`divide-y divide-border ${report.isPlaceholderData ? "opacity-60" : ""}`}>
            {d.rows.map((c) => (
              <li key={c.customerId} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.name || t("customers.noName")}</p>
                  <p className="truncate text-xs text-muted">
                    {c.phone && <span className="font-mono">{c.phone} · </span>}
                    {t("customers.orders", { count: c.orders })} · {t("customers.last", { date: formatDate(c.lastOrderAt, locale) })}
                  </p>
                </div>
                <dl className="grid grid-cols-3 gap-3 text-right text-xs sm:w-96">
                  <div>
                    <dt className="text-muted">{t("customers.kpi.purchases")}</dt>
                    <dd className="font-mono font-semibold tabular-nums">{money(c.purchases)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t("customers.kpi.orderDue")}</dt>
                    <dd className={`font-mono font-semibold tabular-nums ${c.orderDue > 0 ? "text-danger" : ""}`}>{money(c.orderDue)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t("customers.kpi.udhar")}</dt>
                    <dd className={`font-mono font-semibold tabular-nums ${c.udharOverdue > 0 ? "text-danger" : ""}`}>{money(c.udharOutstanding)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={d?.pagination} onPageChange={setPage} disabled={report.isPlaceholderData} />
      </section>
    </div>
  );
}
