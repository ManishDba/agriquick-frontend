"use client";

import { useMemo, useState } from "react";
import { Button, Dialog, ErrorBanner, Icon, SkeletonRows, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useShoppingShop } from "@/modules/cart";
import { PeriodFilter, initialPeriod, periodInvalid, periodParams } from "@/modules/reports";
import { isFeatureEnabled } from "@/config/features";
import { useI18n } from "@/i18n";
import { useDashboard, useResetLayout, useSaveLayout } from "../hooks/useDashboard";
import { RENDERERS } from "./widgets";
import SetupGuide from "./SetupGuide";

// Role ka dashboard: widgets (backend config + user ki banawat), tareekh filter (jin widgets par lagta hai),
// super admin ke liye shop filter, "Customize": dikhe / chhupe, kram, size. Ek hi API call (banawat + data).

const SIZE_CLASS = { sm: "md:col-span-1 lg:col-span-2", md: "md:col-span-1 lg:col-span-3", lg: "md:col-span-2 lg:col-span-6" };

/** setupGuide: "dukaan shuru kaise karein" steps - sirf shop dashboard par (delivery partner ko nahi) */
export default function Dashboard({ setupGuide = false }) {
  const { user } = useAuth();
  const isCustomer = user?.role?.scope === "self";
  if (!isFeatureEnabled("dashboard")) return null; // FEATURE_DASHBOARD band: sirf account summary
  if (isCustomer && isFeatureEnabled("cart")) return <CustomerDashboard />;
  // Shop dashboard: sabse upar "shuru kaise karein" steps
  if (setupGuide && user?.role?.scope === "shop") {
    return (
      <div className="space-y-5">
        <SetupGuide />
        <DashboardBody />
      </div>
    );
  }
  return <DashboardBody />;
}

/** Customer: wishlist kis shop ki - wahi jo khareedte waqt chuni (cart module) */
function CustomerDashboard() {
  const { shopId } = useShoppingShop();
  return <DashboardBody shoppingShopId={shopId} />;
}

function DashboardBody({ shoppingShopId }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const isPlatform = user?.role?.scope === "platform";
  const [period, setPeriod] = useState(() => initialPeriod("30d"));
  const [shopId, setShopId] = useState("");
  const [customizing, setCustomizing] = useState(false);
  const invalid = periodInvalid(period);
  const params = useMemo(() => ({ ...periodParams(period), shopId: isPlatform ? shopId : "", shoppingShopId: shoppingShopId || "" }), [period, shopId, isPlatform, shoppingShopId]);
  const query = useDashboard(params, { enabled: !invalid });
  const data = query.data;
  const layout = data?.layout;
  const visible = layout?.widgets.filter((w) => w.visible) || [];
  const hasRange = visible.some((w) => w.range);

  return (
    <div className="space-y-5">
      <section aria-label={t("dashboard.filters")} className="grid grid-cols-2 gap-3 rounded-card border border-border bg-surface p-3 shadow-card sm:p-4 lg:flex lg:flex-row lg:flex-wrap lg:items-end">
        {hasRange && <PeriodFilter value={period} onChange={setPeriod} showGroup={visible.some((w) => w.key === "salesTrend")} />}
        {isPlatform && (
          <div className="col-span-2 lg:w-56">
            <ShopFilterSelect value={shopId} onChange={setShopId} />
          </div>
        )}
        <div className="col-span-2 flex gap-2 lg:ml-auto">
          <Button size="sm" variant="ghost" icon="refresh" loading={query.isFetching && !query.isPending} onClick={() => query.refetch()} aria-label={t("dashboard.refresh")} title={t("dashboard.refresh")} />
          <Button size="sm" variant="secondary" icon="settings" disabled={!layout} onClick={() => setCustomizing(true)}>
            {t("dashboard.customize")}
          </Button>
        </div>
      </section>

      {query.error && <ErrorBanner error={query.error} onRetry={() => query.refetch()} />}
      {query.isPending && !invalid ? (
        <SkeletonRows rows={6} />
      ) : (
        data && (
          <>
            {!visible.length && <p className="rounded-card border border-dashed border-border p-8 text-center text-sm text-muted">{t("dashboard.allHidden")}</p>}
            <div className={`grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-6 ${query.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`} aria-busy={query.isFetching}>
              {visible.map((w) => (
                <div key={w.key} className={`min-w-0 ${SIZE_CLASS[w.size] || SIZE_CLASS.md}`}>
                  <Widget kind={data.dashboard} widget={w} result={data.widgets[w.key]} />
                </div>
              ))}
            </div>
          </>
        )
      )}

      {customizing && layout && <CustomizeDialog layout={layout} onClose={() => setCustomizing(false)} />}
    </div>
  );
}

/** Ek widget: data -> renderer; galti ho to sirf yahi (baaki dashboard chalta rahe) */
function Widget({ kind, widget, result }) {
  const { t } = useI18n();
  const Render = RENDERERS[kind]?.[widget.key];
  if (!Render || !result) return null;
  if (result.error) {
    return (
      <div className="flex h-full items-start gap-2 rounded-card border border-border bg-surface p-4 text-sm text-muted shadow-card">
        <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
        <span>
          <span className="block font-semibold text-text">{t(`dashboard.w.${widget.key}`)}</span>
          {t(`errors.${result.error.code}`) === `errors.${result.error.code}` ? t("dashboard.widgetFailed") : t(`errors.${result.error.code}`)}
        </span>
      </div>
    );
  }
  return <Render data={result.data} />;
}

/** Banawat: dikhe / chhupe (switch), upar / neeche, size; save ya default */
function CustomizeDialog({ layout, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const save = useSaveLayout();
  const reset = useResetLayout();
  const [items, setItems] = useState(() => layout.widgets.map((w) => ({ key: w.key, visible: w.visible, size: w.size })));

  const move = (i, dir) =>
    setItems((list) => {
      const next = [...list];
      const j = i + dir;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const patch = (i, change) => setItems((list) => list.map((w, j) => (j === i ? { ...w, ...change } : w)));
  const done = (msg) => ({
    onSuccess: () => {
      notify.success(t(msg));
      onClose();
    },
    onError: (err) => notify.error(err),
  });

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={t("dashboard.customizeTitle")}
      description={t("dashboard.customizeHint")}
      footer={
        <>
          <Button variant="ghost" icon="refresh" loading={reset.isPending} disabled={!layout.customized} onClick={() => reset.mutate(undefined, done("dashboard.layoutReset"))}>
            {t("dashboard.resetLayout")}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button icon="badgeCheck" loading={save.isPending} onClick={() => save.mutate(items, done("dashboard.layoutSaved"))}>
            {t("dashboard.saveLayout")}
          </Button>
        </>
      }
    >
      <ol className="divide-y divide-border rounded-theme border border-border">
        {items.map((w, i) => (
          <li key={w.key} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-sm font-semibold">
              <input type="checkbox" checked={w.visible} onChange={(e) => patch(i, { visible: e.target.checked })} className="h-4 w-4 accent-[var(--aq-primary)]" />
              <span className={w.visible ? "" : "text-muted line-through"}>{t(`dashboard.w.${w.key}`)}</span>
            </label>
            <select aria-label={t("dashboard.widgetSize", { name: t(`dashboard.w.${w.key}`) })} value={w.size} onChange={(e) => patch(i, { size: e.target.value })} className={`${controlClass} w-auto border-border py-1.5 text-xs`}>
              {["sm", "md", "lg"].map((s) => (
                <option key={s} value={s}>
                  {t(`dashboard.size.${s}`)}
                </option>
              ))}
            </select>
            <span className="flex gap-1">
              <Button size="icon" variant="ghost" icon="arrowUp" disabled={i === 0} aria-label={t("dashboard.moveUp", { name: t(`dashboard.w.${w.key}`) })} onClick={() => move(i, -1)} />
              <Button size="icon" variant="ghost" icon="arrowDown" disabled={i === items.length - 1} aria-label={t("dashboard.moveDown", { name: t(`dashboard.w.${w.key}`) })} onClick={() => move(i, 1)} />
            </span>
          </li>
        ))}
      </ol>
    </Dialog>
  );
}
