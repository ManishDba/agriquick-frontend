"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ErrorBanner, Icon, SegmentedControl, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { formatMoney, formatQty } from "@/lib/format";
import { useReport } from "../hooks/useReports";
import { reportsHref } from "../config/navigation";
import { BarList, ColumnChart, DataTable, StatTile, periodLabel } from "./Charts";

// Har tab: KPI tiles + chart(s) + table(s). Aankde backend ki report se (yahan koi hisaab nahi, sirf dikhana).

const useFmt = () => {
  const { t, locale } = useI18n();
  return {
    t,
    locale,
    money: (v) => formatMoney(v, locale),
    num: (v) => formatQty(v, locale),
    pct: (v) => (v === null || v === undefined ? "–" : `${Number(v).toFixed(1)}%`),
    mins: (v) => (v === null || v === undefined ? "–" : t("reports.minutes", { count: v })),
  };
};

/** Report load + haalat (load / galti) */
function Loader({ name, params, children }) {
  const query = useReport(name, params);
  if (query.error) return <ErrorBanner error={query.error} onRetry={() => query.refetch()} />;
  if (query.isPending) return <SkeletonRows rows={6} />;
  return <div className={`space-y-5 ${query.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`} aria-busy={query.isFetching}>{children(query.data)}</div>;
}

const Tiles = ({ children }) => <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">{children}</div>;
const Grid = ({ children }) => <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 [&>*]:min-w-0">{children}</div>;

function UncostedNote({ amount }) {
  const { t, money } = useFmt();
  if (!amount) return null;
  return (
    <p className="flex items-start gap-2 rounded-theme border border-accent bg-accent/15 px-3 py-2 text-sm">
      <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
      {t("reports.uncosted", { amount: money(amount) })}
    </p>
  );
}

const series = (rows, key, groupBy, locale) => rows.map((r) => ({ key: r.period, label: periodLabel(r.period, groupBy, locale), value: r[key] }));

// ---------- Overview ----------
export function OverviewTab({ filters }) {
  const { t, locale, money, pct } = useFmt();
  return (
    <Loader name="overview" params={filters}>
      {(d) => {
        const k = d.kpis;
        return (
          <>
            <Tiles>
              <StatTile icon="trendingUp" label={t("reports.kpi.netSales")} value={money(k.netSales)} sub={t("reports.kpi.ordersSub", { count: k.orders, avg: money(k.avgOrder) })} />
              <StatTile icon="rupee" label={t("reports.kpi.grossProfit")} value={money(k.grossProfit)} />
              <StatTile icon="wallet" label={t("reports.kpi.netProfit")} value={money(k.netProfit)} sub={t("reports.kpi.expensesSub", { amount: money(k.expenses) })} warn={k.netProfit < 0} />
              <StatTile icon="received" label={t("reports.kpi.collected")} value={money(k.collected)} />
              <StatTile icon="clock" label={t("reports.kpi.pendingDue")} value={money(k.pendingDue)} />
              <StatTile icon="book" label={t("reports.kpi.udhar")} value={money(k.udharOutstanding)} sub={t("reports.kpi.overdueSub", { amount: money(k.udharOverdue) })} warn={k.udharOverdue > 0} />
              <StatTile icon="warehouse" label={t("reports.kpi.stockValue")} value={money(k.stockValue)} sub={t("reports.kpi.stockSub", { low: k.lowStock, out: k.outOfStock })} warn={k.outOfStock > 0} />
              {k.deliverySuccess !== null && <StatTile icon="truck" label={t("reports.kpi.deliverySuccess")} value={pct(k.deliverySuccess)} />}
            </Tiles>
            <UncostedNote amount={k.uncostedRevenue} />
            <ColumnChart title={t("reports.charts.netSales")} subtitle={t(`reports.groupBy.by.${d.meta.groupBy}`)} data={series(d.series, "net", d.meta.groupBy, locale)} format={money} emptyText={t("reports.noData")} />
            <Grid>
              <BarList title={t("reports.charts.topProducts")} items={d.topProducts.map((p) => ({ key: p.productId, label: p.name, value: p.revenue }))} format={money} emptyText={t("reports.noData")} />
              <BarList title={t("reports.charts.categories")} items={d.categories.slice(0, 8).map((c) => ({ key: c.categoryId ?? "none", label: c.name || t("reports.uncategorised"), value: c.revenue }))} format={money} emptyText={t("reports.noData")} />
              <BarList title={t("reports.charts.methods")} items={d.methods.map((m) => ({ key: m.method, label: t(`reports.value.method.${m.method}`), value: m.net }))} format={money} emptyText={t("reports.noData")} />
              <BarList title={t("reports.charts.aging")} items={d.aging.map((a) => ({ key: a.bucket, label: t(`reports.value.bucket.${a.bucket}`), value: a.amount }))} format={money} emptyText={t("reports.noData")} />
            </Grid>
          </>
        );
      }}
    </Loader>
  );
}

// ---------- Sales ----------
export function SalesTab({ filters }) {
  const { t, locale, money } = useFmt();
  return (
    <Loader name="sales" params={filters}>
      {(d) => (
        <>
          <Tiles>
            <StatTile icon="trendingUp" label={t("reports.kpi.netSales")} value={money(d.totals.net)} sub={t("reports.kpi.refundsSub", { amount: money(d.totals.refunds) })} />
            <StatTile icon="cart" label={t("reports.kpi.orders")} value={d.totals.orders} sub={t("reports.kpi.avgSub", { avg: money(d.totals.avgOrder) })} />
            <StatTile icon="receipt" label={t("reports.kpi.gst")} value={money(d.totals.gst)} />
            <StatTile icon="minus" label={t("reports.kpi.discount")} value={money(d.totals.discount)} />
          </Tiles>
          <ColumnChart title={t("reports.charts.netSales")} subtitle={t(`reports.groupBy.by.${d.meta.groupBy}`)} data={series(d.rows, "net", d.meta.groupBy, locale)} format={money} emptyText={t("reports.noData")} />
          <ColumnChart title={t("reports.charts.orders")} data={series(d.rows, "orders", d.meta.groupBy, locale)} format={(v) => String(v)} emptyText={t("reports.noData")} height={140} />
          {d.tables.map((tb) => (
            <DataTable key={tb.name} table={tb} title={t("reports.tables.sales")} />
          ))}
        </>
      )}
    </Loader>
  );
}

// ---------- Products / categories ----------
export function ProductsTab({ filters, view, onView }) {
  const { t, money, pct, num } = useFmt();
  const [sort, setSort] = useState("revenue");
  const params = view === "products" ? { ...filters, sort, limit: 200 } : filters;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl label={t("reports.tabs.products")} value={view} onChange={onView} options={[{ value: "products", label: t("reports.view.products") }, { value: "categories", label: t("reports.view.categories") }]} />
        {view === "products" && (
          <label className="aq-field">
            <span className="aq-field-label">{t("reports.filters.sort")}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className={`${controlClass} border-border py-1.5`}>
              {["revenue", "quantity", "profit"].map((s) => (
                <option key={s} value={s}>
                  {t(`reports.sort.${s}`)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <Loader name={view} params={params}>
        {(d) => (
          <>
            <Tiles>
              <StatTile icon="trendingUp" label={t("reports.kpi.salesExGst")} value={money(d.totals.revenue)} />
              <StatTile icon="received" label={t("reports.kpi.cogs")} value={money(d.totals.cogs)} />
              <StatTile icon="rupee" label={t("reports.kpi.grossProfit")} value={d.totals.profit === null ? "–" : money(d.totals.profit)} sub={t("reports.kpi.marginSub", { pct: pct(d.totals.margin) })} />
              <StatTile icon="package" label={t("reports.kpi.qty")} value={num(d.totals.quantity)} />
            </Tiles>
            <UncostedNote amount={d.totals.uncostedRevenue} />
            <BarList
              title={t(view === "products" ? "reports.charts.topProducts" : "reports.charts.categories")}
              subtitle={t("reports.charts.bySales")}
              items={d.rows.slice(0, 10).map((r) => ({ key: r.productId ?? r.categoryId ?? "none", label: r.name || t("reports.uncategorised"), value: r.revenue }))}
              format={money}
              emptyText={t("reports.noData")}
            />
            {d.tables.map((tb) => (
              <DataTable key={tb.name} table={tb} title={t(view === "products" ? "reports.tables.products" : "reports.tables.categories")} />
            ))}
          </>
        )}
      </Loader>
    </div>
  );
}

// ---------- Profit & loss ----------
export function ProfitTab({ filters }) {
  const { t, locale, money, pct } = useFmt();
  const { can } = useAuth();
  return (
    <Loader name="profit" params={filters}>
      {(d) => (
        <>
          <Tiles>
            <StatTile icon="trendingUp" label={t("reports.kpi.netRevenue")} value={money(d.totals.netRevenue)} sub={t("reports.kpi.refundsSub", { amount: money(d.totals.refunds) })} />
            <StatTile icon="received" label={t("reports.kpi.cogs")} value={money(d.totals.cogs)} />
            <StatTile icon="rupee" label={t("reports.kpi.grossProfit")} value={money(d.totals.grossProfit)} sub={t("reports.kpi.marginSub", { pct: pct(d.totals.grossMargin) })} />
            <StatTile icon="wallet" label={t("reports.kpi.netProfit")} value={money(d.totals.netProfit)} sub={t("reports.kpi.expensesSub", { amount: money(d.totals.expenses) })} warn={d.totals.netProfit < 0} />
          </Tiles>
          <UncostedNote amount={d.totals.uncostedRevenue} />
          <p className="text-xs text-muted">{t("reports.profitHow")}</p>
          <ColumnChart title={t("reports.charts.netProfit")} subtitle={t(`reports.groupBy.by.${d.meta.groupBy}`)} data={series(d.rows, "netProfit", d.meta.groupBy, locale)} format={money} emptyText={t("reports.noData")} />
          <BarList
            title={t("reports.charts.expenses")}
            items={d.expensesByCategory.map((e) => ({ key: e.category, label: t(`reports.value.category.${e.category}`), value: e.amount }))}
            format={money}
            emptyText={t("reports.noExpenses")}
            action={
              can("expense.manage") && (
                <Link href={reportsHref.expenses} className="text-sm font-semibold text-primary hover:underline">
                  {t("reports.manageExpenses")}
                </Link>
              )
            }
          />
          {d.tables.map((tb, i) => (
            <DataTable key={tb.name} table={tb} title={t(i === 0 ? "reports.tables.profit" : "reports.tables.expenseCategories")} />
          ))}
        </>
      )}
    </Loader>
  );
}

// ---------- Purchases + expenses ----------
export function PurchasesTab({ filters }) {
  const { t, locale, money } = useFmt();
  return (
    <div className="space-y-5">
      <Loader name="purchases" params={filters}>
        {(d) => (
          <>
            <Tiles>
              <StatTile icon="received" label={t("reports.kpi.purchased")} value={money(d.totals.value)} sub={t("reports.kpi.exGstSub", { amount: money(d.totals.taxable) })} />
              <StatTile icon="send" label={t("reports.kpi.paidSuppliers")} value={money(d.totals.paid)} />
              <StatTile icon="alert" label={t("reports.kpi.payable")} value={money(d.totals.payable)} warn={d.totals.payable > 0} />
              <StatTile icon="package" label={t("reports.kpi.receipts")} value={d.totals.receipts} />
            </Tiles>
            <ColumnChart title={t("reports.charts.purchases")} subtitle={t(`reports.groupBy.by.${d.meta.groupBy}`)} data={series(d.rows, "value", d.meta.groupBy, locale)} format={money} emptyText={t("reports.noData")} />
            {d.tables.map((tb, i) => (
              <DataTable key={tb.name} table={tb} title={t(["reports.tables.purchases", "reports.tables.suppliers", "reports.tables.supplierPayments"][i])} />
            ))}
          </>
        )}
      </Loader>
      <Loader name="expenses" params={filters}>
        {(d) => (
          <Grid>
            <BarList
              title={t("reports.charts.expenses")}
              subtitle={t("reports.kpi.expensesTotal", { amount: money(d.totals.amount), count: d.totals.count })}
              items={d.categories.map((c) => ({ key: c.category, label: t(`reports.value.category.${c.category}`), value: c.amount }))}
              format={money}
              emptyText={t("reports.noExpenses")}
              action={
                <Link href={reportsHref.expenses} className="text-sm font-semibold text-primary hover:underline">
                  {t("reports.manageExpenses")}
                </Link>
              }
            />
            <DataTable table={d.tables[0]} title={t("reports.tables.expenses")} />
          </Grid>
        )}
      </Loader>
    </div>
  );
}

// ---------- Stock ----------
export function StockTab({ filters }) {
  const { t, money } = useFmt();
  const { shopId } = filters;
  return (
    <Loader name="stock" params={{ shopId }}>
      {(d) => (
        <>
          <p className="text-xs text-muted">{t("reports.asOfToday")}</p>
          <Tiles>
            <StatTile icon="warehouse" label={t("reports.kpi.stockValue")} value={money(d.totals.value)} sub={d.totals.uncostedPacks ? t("reports.kpi.uncostedPacks", { count: d.totals.uncostedPacks }) : null} warn={d.totals.uncostedPacks > 0} />
            <StatTile icon="package" label={t("reports.kpi.packs")} value={d.totals.total} />
            <StatTile icon="alert" label={t("reports.kpi.lowStock")} value={d.totals.lowStock} warn={d.totals.lowStock > 0} />
            <StatTile icon="ban" label={t("reports.kpi.outOfStock")} value={d.totals.outOfStock} warn={d.totals.outOfStock > 0} />
          </Tiles>
          {d.shops?.length > 0 && <BarList title={t("reports.charts.stockByShop")} items={d.shops.map((s) => ({ key: s.shopId, label: s.name, value: s.value }))} format={money} emptyText={t("reports.noData")} />}
          {d.tables.map((tb, i) => (
            <DataTable key={tb.name} table={tb} title={t(d.shops ? "reports.tables.stockByShop" : ["reports.tables.stockSummary", "reports.tables.lowStock"][i])} />
          ))}
        </>
      )}
    </Loader>
  );
}

// ---------- Customers + udhar ----------
export function CustomersTab({ filters, view, onView }) {
  const { t, money } = useFmt();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(id);
  }, [searchInput]);
  const params = view === "customers" ? { ...filters, search, limit: 200 } : { shopId: filters.shopId, search, limit: 200 };
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl label={t("reports.tabs.customers")} value={view} onChange={onView} options={[{ value: "customers", label: t("reports.view.customers") }, { value: "udhar", label: t("reports.view.udhar") }]} />
        <label className="relative sm:w-72">
          <span className="sr-only">{t("common.search")}</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("reports.searchCustomer")} className={`${controlClass} border-border pl-10`} />
        </label>
      </div>
      <Loader name={view} params={params}>
        {(d) =>
          view === "customers" ? (
            <>
              <Tiles>
                <StatTile icon="users" label={t("reports.kpi.customers")} value={d.totals.customers} />
                <StatTile icon="cart" label={t("reports.kpi.purchases")} value={money(d.totals.purchases)} sub={t("reports.kpi.ordersCount", { count: d.totals.orders })} />
                <StatTile icon="clock" label={t("reports.kpi.orderDue")} value={money(d.totals.orderDue)} warn={d.totals.orderDue > 0} />
                <StatTile icon="book" label={t("reports.kpi.udhar")} value={money(d.totals.udharOutstanding)} />
              </Tiles>
              <BarList title={t("reports.charts.topCustomers")} items={d.rows.slice(0, 10).map((r) => ({ key: r.customerId, label: r.name || r.phone, value: r.purchases }))} format={money} emptyText={t("reports.noData")} />
              <DataTable table={d.tables[0]} title={t("reports.tables.customers")} />
            </>
          ) : (
            <>
              <p className="text-xs text-muted">{t("reports.asOfToday")}</p>
              <Tiles>
                <StatTile icon="book" label={t("reports.kpi.udhar")} value={money(d.totals.outstanding)} sub={t("reports.kpi.accountsCount", { count: d.totals.accounts })} />
                <StatTile icon="alert" label={t("reports.kpi.overdue")} value={money(d.totals.overdue)} warn={d.totals.overdue > 0} />
              </Tiles>
              <BarList title={t("reports.charts.aging")} subtitle={t("reports.charts.agingHint")} items={d.aging.map((a) => ({ key: a.bucket, label: `${t(`reports.value.bucket.${a.bucket}`)} (${a.accounts})`, value: a.amount }))} format={money} emptyText={t("reports.noData")} />
              <DataTable table={d.tables[0]} title={t("reports.tables.udhar")} />
            </>
          )
        }
      </Loader>
    </div>
  );
}

// ---------- Payments ----------
export function PaymentsTab({ filters }) {
  const { t, locale, money } = useFmt();
  return (
    <Loader name="payments" params={filters}>
      {(d) => (
        <>
          <Tiles>
            <StatTile icon="received" label={t("reports.kpi.collected")} value={money(d.totals.net)} sub={t("reports.kpi.refundsSub", { amount: money(d.totals.refunded) })} />
            <StatTile icon="clock" label={t("reports.kpi.pendingDue")} value={money(d.totals.pendingDue)} sub={t("reports.kpi.ordersCount", { count: d.totals.pendingOrders })} warn={d.totals.pendingDue > 0} />
            <StatTile icon="alert" label={t("reports.kpi.failed")} value={d.totals.failed} />
            <StatTile icon="refresh" label={t("reports.kpi.pendingAttempts")} value={d.totals.pendingAttempts} />
          </Tiles>
          <Grid>
            <BarList title={t("reports.charts.methods")} subtitle={t("reports.charts.netOfRefunds")} items={d.methods.map((m) => ({ key: m.method, label: t(`reports.value.method.${m.method}`), value: m.net }))} format={money} emptyText={t("reports.noData")} />
            <BarList title={t("reports.charts.pendingByMethod")} items={d.pendingByMethod.map((m) => ({ key: m.method, label: t(`reports.value.orderMethod.${m.method}`), value: m.due }))} format={money} emptyText={t("reports.noPending")} />
          </Grid>
          <ColumnChart title={t("reports.charts.collected")} subtitle={t(`reports.groupBy.by.${d.meta.groupBy}`)} data={series(d.series, "collected", d.meta.groupBy, locale)} format={money} emptyText={t("reports.noData")} />
          {d.tables.map((tb, i) => (
            <DataTable key={tb.name} table={tb} title={t(["reports.tables.methods", "reports.tables.pending"][i])} />
          ))}
        </>
      )}
    </Loader>
  );
}

// ---------- Delivery ----------
export function DeliveryTab({ filters }) {
  const { t, locale, pct, mins } = useFmt();
  return (
    <Loader name="delivery" params={filters}>
      {(d) => (
        <>
          <Tiles>
            <StatTile icon="truck" label={t("reports.kpi.delivered")} value={d.totals.delivered} sub={t("reports.kpi.assignedSub", { count: d.totals.assigned })} />
            <StatTile icon="badgeCheck" label={t("reports.kpi.successRate")} value={pct(d.totals.successRate)} sub={t("reports.kpi.failedSub", { count: d.totals.failed })} warn={d.totals.failed > 0} />
            <StatTile icon="clock" label={t("reports.kpi.avgTotal")} value={mins(d.totals.avgTotalMin)} sub={t("reports.kpi.avgRideSub", { time: mins(d.totals.avgRideMin) })} />
            <StatTile icon="send" label={t("reports.kpi.acceptance")} value={pct(d.totals.acceptanceRate)} sub={t("reports.kpi.rejectedSub", { count: d.totals.rejected })} />
          </Tiles>
          <ColumnChart title={t("reports.charts.delivered")} subtitle={t(`reports.groupBy.by.${d.meta.groupBy}`)} data={series(d.series, "delivered", d.meta.groupBy, locale)} format={(v) => String(v)} emptyText={t("reports.noData")} height={140} />
          <BarList title={t("reports.charts.failureReasons")} items={d.failureReasons.map((r) => ({ key: r.reason, label: t(`notifications.reason.${r.reason}`), value: r.count }))} format={(v) => String(v)} emptyText={t("reports.noFailures")} />
          {d.tables.map((tb, i) => (
            <DataTable key={tb.name} table={tb} title={t(["reports.tables.partners", "reports.tables.failures"][i])} />
          ))}
        </>
      )}
    </Loader>
  );
}
