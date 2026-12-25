"use client";

import Link from "next/link";
import { Badge, Button, Icon, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useState } from "react";
import { AreaChart, BarList, Meter, SplitBar, StatTile, catColor, periodLabel } from "@/modules/reports";
import { reportsHref } from "@/modules/reports/config/navigation";
import { orderHref } from "@/modules/orders/config/navigation";
import { ORDER_STATUSES } from "@/modules/orders/config/orderOptions";
import { inventoryHref } from "@/modules/inventory/config/navigation";
import { collectionsHref } from "@/modules/collections/config/navigation";
import PayDuesButton from "@/modules/collections/components/PayDuesButton";
import { cartHref } from "@/modules/cart/config/navigation";
import { deliveryHref } from "@/modules/delivery/config/navigation";
import { AVAILABILITY, AVAILABILITY_TONE } from "@/modules/delivery/config/deliveryOptions";
import { useSetMyAvailability } from "@/modules/delivery/hooks/useDeliveryQueries";
import { Empty, MoreLink, OrderList, Panel, TileRow, useMoney } from "./common";

// Widget key -> kaise dikhe (data backend se: GET /api/dashboard). Har dashboard (admin / shop / customer / delivery)
// ki apni list. Charts reports module ke (ek series ek rang, tooltip, table reports page par).

const pct = (v) => (v === null || v === undefined ? "–" : `${Number(v).toFixed(1).replace(/\.0$/, "")}%`);
const trendData = (d, metric, locale) => d.rows.map((r) => ({ key: r.period, label: periodLabel(r.period, d.groupBy, locale), value: Number(r[metric]) || 0 }));
// Rang hisse ke saath bandha (kram ke saath nahi): filter se bache hisson ka rang nahi badalta
const METHOD_ORDER = ["CASH", "UPI", "CARD", "ONLINE", "BANK_TRANSFER", "UDHAAR", "CHEQUE", "OTHER"];
const methodColor = (m) => {
  const i = METHOD_ORDER.indexOf(String(m).toUpperCase() === "BANK" ? "BANK_TRANSFER" : String(m).toUpperCase());
  return catColor(i < 0 ? 7 : i);
};
const count = (v) => String(v);

/** Bikri ka rukh: area chart, upar Bikri / Orders chuno (ek samay ek hi - ek y-axis) */
function SalesTrend({ data }) {
  const { t, locale } = useI18n();
  const money = useMoney();
  const [metric, setMetric] = useState("net");
  const toggle = (
    <div role="radiogroup" aria-label={t("dashboard.chart.metric")} className="inline-flex rounded-theme border border-border bg-surface-muted p-0.5 text-xs font-semibold">
      {["net", "orders"].map((m) => (
        <button key={m} type="button" role="radio" aria-checked={metric === m} onClick={() => setMetric(m)} className={`min-h-10 rounded-theme px-3 py-1 transition-colors sm:min-h-0 sm:px-2.5 ${metric === m ? "bg-surface text-text shadow-card" : "text-muted hover:text-text"}`}>
          {t(`dashboard.chart.${m}`)}
        </button>
      ))}
    </div>
  );
  return <AreaChart title={t("dashboard.w.salesTrend")} subtitle={t(`reports.groupBy.by.${data.groupBy}`)} data={trendData(data, metric, locale)} format={metric === "net" ? money : count} emptyText={t("reports.noData")} action={toggle} />;
}

function OrderStatus({ data }) {
  const { t } = useI18n();
  return (
    <SplitBar
      title={t("dashboard.w.orderStatus")}
      subtitle={t("dashboard.inPeriod")}
      totalLabel={t("dashboard.chart.totalOrders")}
      items={ORDER_STATUSES.map((s, i) => ({ key: s, label: t(`orders.status.${s}`), value: data.counts[s] || 0, color: catColor(i) }))}
      format={(v) => String(v)}
      emptyText={t("dashboard.noOrders")}
      action={<MoreLink href={orderHref.list}>{t("dashboard.all")}</MoreLink>}
    />
  );
}

function RecentOrders({ data, showShop }) {
  const { t } = useI18n();
  return (
    <Panel title={t("dashboard.w.recentOrders")} action={<MoreLink href={orderHref.list}>{t("dashboard.all")}</MoreLink>}>
      <OrderList orders={data.orders} showShop={showShop} />
    </Panel>
  );
}

function PaymentMethods({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  return (
    <SplitBar
      title={t("dashboard.w.paymentMethods")}
      subtitle={t("dashboard.received", { amount: money(data.totals.net) })}
      totalLabel={t("dashboard.chart.received")}
      items={data.methods.map((m) => ({ key: m.method, label: t(`reports.value.method.${m.method}`), value: m.net, color: methodColor(m.method) }))}
      format={money}
      emptyText={t("reports.noData")}
      action={<MoreLink href={reportsHref.tab("payments")}>{t("dashboard.report")}</MoreLink>}
    />
  );
}

function DeliveryStats({ data }) {
  const { t } = useI18n();
  const d = data.totals;
  return (
    <Panel title={t("dashboard.w.delivery")} action={<MoreLink href={reportsHref.tab("delivery")}>{t("dashboard.report")}</MoreLink>}>
      <div className="grid grid-cols-2 gap-3">
        <StatTile icon="truck" label={t("reports.kpi.delivered")} value={d.delivered} sub={t("reports.kpi.assignedSub", { count: d.assigned })} />
        <Meter label={t("reports.kpi.successRate")} value={d.successRate} sub={t("reports.kpi.failedSub", { count: d.failed })} warn={d.failed > 0} />
      </div>
    </Panel>
  );
}

// ---------- SUPER ADMIN ----------
const admin = {
  kpis: AdminKpis,
  shopsStatus: AdminShopsStatus,
  complaints: AdminComplaints,
  activity: AdminActivity,
  salesTrend: SalesTrend,
  orderStatus: OrderStatus,
  topShops: AdminTopShops,
  profit: ({ data }) => <ProfitTiles totals={data.totals} />,
  paymentMethods: PaymentMethods,
  users: AdminUsers,
  delivery: DeliveryStats,
  stock: ({ data }) => <StockWidget data={data} />,
  recentOrders: ({ data }) => <RecentOrders data={data} showShop />,
};

function ProfitTiles({ totals }) {
  const { t } = useI18n();
  const money = useMoney();
  return (
    <Panel title={t("dashboard.w.profit")} action={<MoreLink href={reportsHref.tab("profit")}>{t("dashboard.report")}</MoreLink>}>
      <div className="grid grid-cols-2 gap-3">
        <StatTile icon="rupee" label={t("reports.kpi.grossProfit")} value={money(totals.grossProfit)} sub={t("reports.kpi.marginSub", { pct: pct(totals.grossMargin) })} />
        <StatTile icon="wallet" label={t("reports.kpi.netProfit")} value={money(totals.netProfit)} sub={t("reports.kpi.expensesSub", { amount: money(totals.expenses) })} warn={totals.netProfit < 0} />
      </div>
      <div className="mt-3">
        <Meter label={t("dashboard.chart.margin")} value={totals.grossMargin} />
      </div>
    </Panel>
  );
}

function StockWidget({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  if (data.shops) {
    return <BarList title={t("dashboard.w.stock")} subtitle={t("dashboard.stockSub", { low: data.totals.lowStock, out: data.totals.outOfStock })} items={data.shops.map((s) => ({ key: s.shopId, label: s.name, value: s.value }))} format={money} emptyText={t("reports.noData")} action={<MoreLink href={reportsHref.tab("stock")}>{t("dashboard.report")}</MoreLink>} />;
  }
  return <StockAlerts data={data} />;
}

function StockAlerts({ data }) {
  const { t, locale } = useI18n();
  return (
    <Panel title={t("dashboard.w.stockAlerts")} action={<MoreLink href={inventoryHref.stock()}>{t("dashboard.all")}</MoreLink>}>
      <p className="mb-2 flex flex-wrap gap-2 text-xs">
        <Badge tone={data.totals.outOfStock ? "danger" : "neutral"}>{t("dashboard.outCount", { count: data.totals.outOfStock })}</Badge>
        <Badge tone={data.totals.lowStock ? "warning" : "neutral"}>{t("dashboard.lowCount", { count: data.totals.lowStock })}</Badge>
      </p>
      {!data.items.length ? (
        <p className="py-4 text-center text-sm text-muted">{t("dashboard.stockOk")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.items.map((i) => (
            <li key={i.variantId} className="flex items-center gap-2 py-2 text-sm">
              <Icon name={i.status === "out" ? "ban" : "alert"} size={14} className={i.status === "out" ? "text-danger" : "text-accent"} />
              <span className="min-w-0 flex-1 truncate">
                {i.product} <span className="text-muted">· {i.pack}</span>
              </span>
              <span className="shrink-0 font-mono text-xs tabular-nums">{new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN").format(i.available)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// ---------- SHOP ADMIN ----------
const shop = {
  today: ShopToday,
  kpis: ShopKpis,
  salesTrend: SalesTrend,
  orderStatus: OrderStatus,
  stockAlerts: StockAlerts,
  topProducts: ShopTopProducts,
  payments: ({ data }) => <PaymentMethods data={data} />,
  udhar: ShopUdhar,
  customers: ShopCustomers,
  delivery: DeliveryStats,
  recentOrders: RecentOrders,
};

// ---------- CUSTOMER ----------
const customer = {
  summary: CustomerSummary,
  activeOrders: CustomerActiveOrders,
  pendingPayments: CustomerPendingPayments,
  recentOrders: ({ data }) => <RecentOrders data={data} showShop />,
  wishlist: CustomerWishlist,
};

// ---------- DELIVERY PARTNER ----------
function Availability({ data }) {
  const { t } = useI18n();
  const notify = useNotify();
  const set = useSetMyAvailability();
  const change = (a) => set.mutate(a, { onSuccess: () => notify.success(t("dashboard.availabilitySaved")), onError: (err) => notify.error(err) });
  return (
    <Panel title={t("dashboard.w.availability")}>
      <p className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <Badge tone={AVAILABILITY_TONE[data.availability]}>{t(`delivery.availability.${data.availability}`)}</Badge>
        <Badge tone={data.verificationStatus === "VERIFIED" ? "success" : "warning"}>{t(`delivery.verification.${data.verificationStatus}`)}</Badge>
      </p>
      <div role="radiogroup" aria-label={t("dashboard.w.availability")} className="flex flex-wrap gap-2">
        {AVAILABILITY.filter((a) => a !== "BUSY").map((a) => (
          <Button key={a} size="sm" variant={data.availability === a ? "primary" : "secondary"} role="radio" aria-checked={data.availability === a} loading={set.isPending && set.variables === a} disabled={data.availability === a} onClick={() => change(a)}>
            {t(`delivery.availability.${a}`)}
          </Button>
        ))}
      </div>
    </Panel>
  );
}

const delivery = {
  availability: Availability,
  performance: DeliveryPerformance,
  assignments: DeliveryAssignments,
  completed: DeliveryCompleted,
};

function AdminKpis({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  return (
    <TileRow>
      <StatTile tone={1} icon="store" label={t("dashboard.kpi.shops")} value={data.shops.active} sub={t("dashboard.kpi.ofTotal", { count: data.shops.total })} />
      <StatTile tone={3} icon="users" label={t("dashboard.kpi.users")} value={data.users.total} sub={t("dashboard.kpi.usersSub", { customers: data.users.customers, partners: data.users.partners })} />
      {data.sales && <StatTile tone={2} icon="trendingUp" label={t("reports.kpi.netSales")} value={money(data.sales.net)} sub={t("dashboard.inPeriod")} />}
      {data.sales && <StatTile tone={4} icon="cart" label={t("reports.kpi.orders")} value={data.sales.orders} sub={t("reports.kpi.avgSub", { avg: money(data.sales.avgOrder) })} />}
    </TileRow>
  );
}

function AdminTopShops({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  return <BarList title={t("dashboard.w.topShops")} subtitle={t("reports.charts.bySales")} items={data.rows.map((r) => ({ key: r.shopId, label: r.name, value: r.revenue }))} format={money} emptyText={t("reports.noData")} action={<MoreLink href={reportsHref.tab("sales")}>{t("dashboard.report")}</MoreLink>} />;
}

function AdminUsers({ data }) {
  const { t } = useI18n();
  const ROLES = ["CUSTOMER", "DELIVERY_PARTNER", "SHOP_ADMIN", "SUPER_ADMIN"];
  const keys = [...ROLES, ...Object.keys(data.byRole).filter((k) => !ROLES.includes(k))];
  return <SplitBar title={t("dashboard.w.users")} subtitle={t("dashboard.chart.total", { count: Object.values(data.byRole).reduce((s, v) => s + v, 0) })} totalLabel={t("dashboard.chart.users")} items={keys.map((k, i) => ({ key: k, label: t(`dashboard.role.${k}`) === `dashboard.role.${k}` ? k : t(`dashboard.role.${k}`), value: data.byRole[k] || 0, color: catColor(i) }))} format={count} emptyText={t("reports.noData")} action={<MoreLink href="/dashboard/users">{t("dashboard.all")}</MoreLink>} />;
}

function ShopToday({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  return (
    <div className="space-y-3">
      <TileRow>
        {data.sales && <StatTile tone={1} icon="trendingUp" label={t("dashboard.kpi.todaySales")} value={money(data.sales.net)} sub={t("reports.kpi.ordersCount", { count: data.sales.orders })} />}
        {data.collected !== null && <StatTile tone={2} icon="received" label={t("dashboard.kpi.todayCollected")} value={money(data.collected)} />}
        <StatTile tone={3} icon="clock" label={t("dashboard.kpi.toConfirm")} value={data.toConfirm} warn={data.toConfirm > 0} sub={t("dashboard.kpi.needsAction")} />
        <StatTile tone={4} icon="package" label={t("dashboard.kpi.toPack")} value={data.toPack} sub={t("dashboard.kpi.readyOut", { ready: data.ready, out: data.outForDelivery })} />
      </TileRow>
    </div>
  );
}

function ShopKpis({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  return (
    <div className="space-y-3">
      <TileRow>
        <StatTile tone={1} icon="trendingUp" label={t("reports.kpi.netSales")} value={money(data.netSales)} sub={t("reports.kpi.ordersSub", { count: data.orders, avg: money(data.avgOrder) })} />
        <StatTile tone={2} icon="rupee" label={t("reports.kpi.grossProfit")} value={money(data.grossProfit)} sub={t("reports.kpi.expensesSub", { amount: money(data.grossProfit - data.netProfit) })} />
        <StatTile tone={3} icon="received" label={t("reports.kpi.collected")} value={money(data.collected)} />
        <StatTile tone={4} icon="clock" label={t("reports.kpi.pendingDue")} value={money(data.pendingDue)} warn={data.pendingDue > 0} />
      </TileRow>
      {data.uncostedRevenue > 0 && <p className="text-xs text-muted">{t("dashboard.uncosted")}</p>}
    </div>
  );
}

function ShopTopProducts({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  return <BarList title={t("dashboard.w.topProducts")} subtitle={t("reports.charts.bySales")} items={data.rows.map((r) => ({ key: r.productId, label: r.name, value: r.revenue }))} format={money} emptyText={t("reports.noData")} action={<MoreLink href={reportsHref.tab("products")}>{t("dashboard.report")}</MoreLink>} />;
}

function ShopUdhar({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  return (
    <BarList
      title={t("dashboard.w.udhar")}
      subtitle={t("dashboard.udharSub", { amount: money(data.totals.outstanding), overdue: money(data.totals.overdue) })}
      items={data.aging.map((a) => ({ key: a.bucket, label: `${t(`reports.value.bucket.${a.bucket}`)} (${a.accounts})`, value: a.amount }))}
      format={money}
      emptyText={t("dashboard.noUdhar")}
      action={<MoreLink href={collectionsHref.dues}>{t("dashboard.all")}</MoreLink>}
    />
  );
}

function ShopCustomers({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  return <BarList title={t("dashboard.w.customers")} subtitle={t("dashboard.customersSub", { count: data.totals.customers })} items={data.rows.map((r) => ({ key: r.customerId, label: r.name || r.phone, value: r.purchases }))} format={money} emptyText={t("reports.noData")} action={<MoreLink href={reportsHref.tab("customers")}>{t("dashboard.report")}</MoreLink>} />;
}

function CustomerSummary({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  return (
    <TileRow>
      <StatTile tone={1} icon="cart" label={t("dashboard.kpi.myOrders")} value={data.total} />
      <StatTile tone={3} icon="truck" label={t("dashboard.kpi.active")} value={data.active} />
      <StatTile tone={2} icon="badgeCheck" label={t("dashboard.kpi.delivered")} value={data.delivered} />
      {data.due !== null && <StatTile tone={4} icon="wallet" label={t("dashboard.kpi.toPay")} value={money(data.due)} warn={data.due > 0} action={data.due > 0 && <PayDuesButton />} />}
    </TileRow>
  );
}

function CustomerActiveOrders({ data }) {
  const { t } = useI18n();
  return (
    <Panel title={t("dashboard.w.activeOrders")} action={<MoreLink href={orderHref.list}>{t("dashboard.all")}</MoreLink>}>
      <OrderList orders={data.orders} track={(o) => (o.fulfillment === "delivery" ? deliveryHref.track(o.id) : orderHref.details(o.id))} />
    </Panel>
  );
}

function CustomerPendingPayments({ data }) {
  const { t } = useI18n();
  const money = useMoney();
  const nothing = !data.orders.length && !data.accounts.length;
  return (
    <Panel
      title={t("dashboard.w.pendingPayments")}
      action={
        <span className="flex items-center gap-3">
          {!nothing && <PayDuesButton />}
          <MoreLink href={collectionsHref.dues}>{t("dashboard.all")}</MoreLink>
        </span>
      }
    >
      {nothing ? (
        <p className="py-6 text-center text-sm text-muted">{t("dashboard.nothingDue")}</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {data.orders.map((o) => (
            <li key={`o${o.id}`}>
              <Link href={orderHref.details(o.id, { pay: true })} className="flex items-center justify-between gap-3 py-2.5 hover:text-primary">
                <span>#{o.orderNumber}</span>
                <span className="font-mono font-semibold tabular-nums">{money(o.amountDue)}</span>
              </Link>
            </li>
          ))}
          {data.accounts.map((a) => (
            <li key={`k${a.id}`} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0 truncate">
                {t("dashboard.khataAt", { shop: a.shop?.name || "" })}
                {a.balance.overdue > 0 && <Badge tone="danger" className="ml-2">{t("dashboard.overdue")}</Badge>}
              </span>
              <span className="font-mono font-semibold tabular-nums">{money(a.balance.outstanding)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function CustomerWishlist({ data }) {
  const { t } = useI18n();
  return (
    <Panel title={t("dashboard.w.wishlist")} action={<MoreLink href={cartHref.wishlist}>{t("dashboard.allCount", { count: data.count })}</MoreLink>}>
      {!data.products.length ? (
        <p className="py-6 text-center text-sm text-muted">{t("dashboard.wishlistEmpty")}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {data.products.map((p) => (
            <li key={p.id}>
              <Link href={cartHref.product(p.id, data.shopId)} className="block rounded-theme border border-border p-2 text-sm hover:border-primary">
                <span className="mb-2 flex aspect-square items-center justify-center overflow-hidden rounded-theme bg-surface-muted text-primary">
                  {/* eslint-disable-next-line @next/next/no-img-element -- product image (storage URL) */}
                  {p.image ? <img src={p.image} alt="" className="h-full w-full object-cover" /> : <Icon name="package" size={28} />}
                </span>
                <span className="line-clamp-2 font-semibold">{p.name}</span>
                {p.status !== "ok" && <span className="block text-xs text-danger">{t(`cart.state.${p.status}`)}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function DeliveryPerformance({ data }) {
  const { t } = useI18n();
  return (
    <Panel title={t("dashboard.w.performance")}>
      <div className="grid grid-cols-2 gap-3">
        <StatTile icon="badgeCheck" label={t("dashboard.kpi.deliveredAll")} value={data.delivered} sub={t("dashboard.kpi.last30", { count: data.deliveredLast30 })} />
        <Meter label={t("reports.kpi.successRate")} value={data.successRate} sub={data.avgDeliveryMinutes === null ? null : t("reports.minutes", { count: data.avgDeliveryMinutes })} />
      </div>
    </Panel>
  );
}

function DeliveryAssignments({ data }) {
  const { t, locale } = useI18n();
  return (
    <Panel title={t("dashboard.w.assignments")} action={<MoreLink href={deliveryHref.mine}>{t("dashboard.all")}</MoreLink>}>
      {data.waiting > 0 && <p className="mb-2 text-sm font-semibold text-accent">{t("dashboard.waitingAnswer", { count: data.waiting })}</p>}
      {!data.assignments.length ? (
        <p className="py-6 text-center text-sm text-muted">{t("dashboard.noAssignments")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.assignments.map((a) => (
            <li key={a.id}>
              <Link href={a.status === "PENDING" ? deliveryHref.mine : deliveryHref.active(a.order.id)} className="flex items-center gap-3 py-2.5 hover:text-primary">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    #{a.order.orderNumber}
                    <Badge tone={a.status === "PENDING" ? "warning" : "info"}>{t(`dashboard.assignment.${a.status}`)}</Badge>
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {a.shop?.name} · {formatDate(a.assignedAt, locale, true)}
                  </span>
                </span>
                <Icon name="chevronRight" size={16} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function DeliveryCompleted({ data }) {
  const { t, locale } = useI18n();
  const money = useMoney();
  return (
    <Panel title={t("dashboard.w.completed")}>
      <p className="mb-2 text-sm">{t("dashboard.completedSub", { count: data.count, amount: money(data.value) })}</p>
      {!data.orders.length ? (
        <p className="py-6 text-center text-sm text-muted">{t("dashboard.noCompleted")}</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {data.orders.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 truncate">
                #{o.orderNumber} <span className="text-xs text-muted">· {o.contactName} · {formatDate(o.deliveredAt, locale, true)}</span>
              </span>
              <span className="font-mono tabular-nums">{money(o.grandTotal)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function AdminShopsStatus({ data }) {
  const { t } = useI18n();
  return (
    <SplitBar
      title={t("dashboard.w.shopsStatus")}
      totalLabel={t("dashboard.chart.shops")}
      items={["active", "inactive", "suspended"].map((k, i) => ({ key: k, label: t(`shops.status.${k}`), value: data[k], color: catColor(i) }))}
      format={count}
      emptyText={t("reports.noData")}
      action={<MoreLink href="/dashboard/shops">{t("dashboard.all")}</MoreLink>}
    />
  );
}

function AdminComplaints({ data }) {
  const { t } = useI18n();
  const open = (data.counts.OPEN || 0) + (data.counts.IN_PROGRESS || 0);
  return (
    <Panel title={t("dashboard.w.complaints")} action={<MoreLink href="/dashboard/complaints">{t("dashboard.all")}</MoreLink>}>
      <p className="mb-2 text-sm">{t("dashboard.openComplaints", { count: open })}</p>
      {!data.latest.length ? (
        <p className="py-4 text-center text-sm text-muted">{t("dashboard.noComplaints")}</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {data.latest.map((c) => (
            <li key={c.id}>
              <Link href={`/dashboard/complaints/details?id=${c.id}`} className="flex items-center gap-2 py-2 hover:text-primary">
                <span className="min-w-0 flex-1 truncate">{c.subject}</span>
                {c.priority === "HIGH" && <Badge tone="danger">{t("complaints.priority.HIGH")}</Badge>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function AdminActivity({ data }) {
  const { t, locale } = useI18n();
  return (
    <Panel title={t("dashboard.w.activity")} action={<MoreLink href="/dashboard/audit">{t("dashboard.all")}</MoreLink>}>
      <ul className="divide-y divide-border text-sm">
        {data.logs.map((l) => (
          <li key={l.id}>
            <Link href={`/dashboard/audit/details?id=${l.id}`} className="block py-2 hover:text-primary">
              <span className="block truncate">{l.summary}</span>
              <span className="block truncate text-xs text-muted">
                {l.user?.name || t("audit.system")} · {formatDate(l.createdAt, locale, true)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export const RENDERERS = { admin, shop, customer, delivery };
export { Empty };
