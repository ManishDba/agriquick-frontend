"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, Icon, PageHeader, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { isFeatureEnabled } from "@/config/features";
import { useExportReport } from "../hooks/useReports";
import { reportsHref } from "../config/navigation";
import { TABS } from "../config/reportOptions";
import PeriodFilter, { initialPeriod, periodInvalid, periodParams } from "./PeriodFilter";
import { OverviewTab, SalesTab, ProductsTab, ProfitTab, PurchasesTab, StockTab, CustomersTab, PaymentsTab, DeliveryTab } from "./ReportTabs";

// Reports & analytics: upar filters (tareekh, shop - super admin, group), tabs, PDF / Excel.
// Tab URL mein (?tab=) - link share / wapas aane par wahi. Shop admin ko shop chunne ka option nahi (sirf apni).

const TAB_ICON = { overview: "chart", sales: "trendingUp", products: "package", profit: "rupee", purchases: "received", stock: "warehouse", customers: "users", payments: "wallet", delivery: "truck" };

export default function ReportsPage() {
  const { t } = useI18n();
  const { user, can } = useAuth();
  const notify = useNotify();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const isPlatform = user.role.scope === "platform";
  const tabs = TABS.filter((tab) => tab !== "delivery" || can("delivery.assign") || isPlatform);
  const tab = tabs.includes(params.get("tab")) ? params.get("tab") : "overview";
  const [period, setPeriod] = useState(() => initialPeriod("30d"));
  const [shopId, setShopId] = useState("");
  const [sub, setSub] = useState({ products: "products", customers: "customers" }); // tab ke andar ka report
  const exporter = useExportReport();

  const filters = useMemo(() => ({ ...periodParams(period), shopId: isPlatform ? shopId : "" }), [period, shopId, isPlatform]);
  const reportName = tab === "products" ? sub.products : tab === "customers" ? sub.customers : tab === "profit" ? "profit" : tab;
  const invalid = periodInvalid(period);

  const setTab = (next) => router.replace(`${pathname}?tab=${next}`, { scroll: false });
  const doExport = (format) => exporter.mutate({ name: reportName, params: filters, format }, { onError: (err) => notify.error(err) });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("reports.title")}
        description={isPlatform ? t("reports.descriptionPlatform") : t("reports.description")}
        actions={
          <>
            {can("expense.manage") && isFeatureEnabled("expenses") && (
              <Link href={reportsHref.expenses} className="inline-flex items-center gap-1.5 rounded-theme border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary">
                <Icon name="wallet" size={14} />
                {t("reports.nav.expenses")}
              </Link>
            )}
            <Button size="sm" variant="secondary" icon="printer" disabled={invalid} loading={exporter.isPending && exporter.variables?.format === "pdf"} onClick={() => doExport("pdf")}>
              {t("reports.export.pdf")}
            </Button>
            <Button size="sm" icon="download" disabled={invalid} loading={exporter.isPending && exporter.variables?.format === "xlsx"} onClick={() => doExport("xlsx")}>
              {t("reports.export.excel")}
            </Button>
          </>
        }
      />

      {/* Filters: ek line (mobile par lipat jaati hai) */}
      <section aria-label={t("reports.filters.title")} className="grid grid-cols-2 gap-3 rounded-card border border-border bg-surface p-3 shadow-card sm:p-4 lg:flex lg:flex-row lg:flex-wrap lg:items-end">
        <PeriodFilter value={period} onChange={setPeriod} />
        {isPlatform && (
          <div className="col-span-2 lg:w-56">
            <ShopFilterSelect value={shopId} onChange={setShopId} />
          </div>
        )}
      </section>

      {/* Tabs: mobile par sarakte */}
      <nav aria-label={t("reports.tabsLabel")} className="-mx-1 overflow-x-auto px-1">
        <ul role="tablist" className="flex min-w-max gap-1 rounded-theme bg-surface-muted p-1">
          {tabs.map((tb) => (
            <li key={tb} role="presentation">
              <button
                type="button"
                role="tab"
                aria-selected={tab === tb}
                onClick={() => setTab(tb)}
                className={`flex min-h-11 items-center gap-1.5 rounded-theme px-3 py-2 text-sm font-semibold transition-colors sm:min-h-0 ${tab === tb ? "bg-surface text-text shadow-card" : "text-muted hover:text-text"}`}
              >
                <Icon name={TAB_ICON[tb]} size={16} />
                {t(`reports.tabs.${tb}`)}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {invalid ? null : (
        <div role="tabpanel" aria-label={t(`reports.tabs.${tab}`)}>
          {tab === "overview" && <OverviewTab filters={filters} />}
          {tab === "sales" && <SalesTab filters={filters} />}
          {tab === "products" && <ProductsTab filters={filters} view={sub.products} onView={(v) => setSub((s) => ({ ...s, products: v }))} />}
          {tab === "profit" && <ProfitTab filters={filters} />}
          {tab === "purchases" && <PurchasesTab filters={filters} />}
          {tab === "stock" && <StockTab filters={filters} />}
          {tab === "customers" && <CustomersTab filters={filters} view={sub.customers} onView={(v) => setSub((s) => ({ ...s, customers: v }))} />}
          {tab === "payments" && <PaymentsTab filters={filters} />}
          {tab === "delivery" && <DeliveryTab filters={filters} />}
        </div>
      )}
    </div>
  );
}
