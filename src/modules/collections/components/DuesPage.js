"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { khataHref } from "@/modules/khata/config/navigation";
import { orderHref } from "@/modules/orders/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useDues, useReminders } from "../hooks/useCollectionsQueries";
import { CHANNELS, CHANNEL_ICON, REMINDER_STATUSES, REMINDER_TONE } from "../config/collectionsOptions";
import { ReminderSettingsDialog, SendReminderDialog } from "./ReminderDialogs";

const TABS = ["overdue", "upcoming", "all", "orders", "reminders"];

// Baaki paisa + reminders: overdue / aane wala udhar (khata ka hisaab), orders ka baaki, reminder itihaas.
// Shop: har khate par "Yaad dilayein" + settings. Customer: apna baaki + mile reminders.
export default function DuesPage() {
  const { t, locale } = useI18n();
  const { user: me, can } = useAuth();
  const isCustomer = me.role.scope === "self";
  const isPlatform = me.role.scope === "platform";
  const manage = can("reminder.send");
  const [tab, setTab] = useState(isCustomer ? "all" : "overdue");
  const [shopId, setShopId] = useState("");
  const [withinDays, setWithinDays] = useState(7);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const summary = useDues({ shopId: isPlatform ? shopId : "", withinDays, limit: 1 });
  const t2 = summary.data?.totals;
  const money = (v) => formatMoney(v, locale);
  const needShop = isPlatform && !shopId;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(isCustomer ? "collections.dues.titleMine" : "collections.dues.title")}
        description={t(isCustomer ? "collections.dues.descriptionMine" : "collections.dues.description")}
        actions={
          manage && (
            <Button size="sm" variant="secondary" icon="settings" disabled={needShop} onClick={() => setSettingsOpen(true)}>
              {t("collections.settings.open")}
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
      {t2 && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon="alert" label={t("collections.dues.overdue")} value={money(t2.overdue.amount)} sub={t("collections.dues.khataCount", { count: t2.overdue.count })} tone={t2.overdue.amount > 0 ? "text-danger" : ""} />
          <Stat icon="bell" label={t("collections.dues.upcoming", { days: t2.upcoming.withinDays })} value={money(t2.upcoming.amount)} sub={t("collections.dues.khataCount", { count: t2.upcoming.count })} />
          <Stat icon="book" label={t("collections.dues.outstanding")} value={money(t2.outstanding.amount)} sub={t("collections.dues.khataCount", { count: t2.outstanding.count })} />
          <Stat icon="receipt" label={t("collections.dues.orders")} value={money(t2.orders.amount)} sub={t("collections.dues.orderCount", { count: t2.orders.count })} />
        </dl>
      )}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div role="tablist" aria-label={t("collections.dues.tabs")} className="flex gap-2 overflow-x-auto border-b border-border p-3">
          {TABS.filter((x) => !(isCustomer && (x === "overdue" || x === "upcoming"))).map((x) => (
            <button
              key={x}
              type="button"
              role="tab"
              aria-selected={tab === x}
              onClick={() => setTab(x)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${tab === x ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-text"}`}
            >
              {t(`collections.dues.tab.${x}`)}
            </button>
          ))}
        </div>
        {needShop ? (
          <EmptyState icon="store" title={t("collections.dues.pickShop")} />
        ) : tab === "orders" ? (
          <OrdersDue shopId={shopId} />
        ) : tab === "reminders" ? (
          <ReminderLog shopId={isPlatform ? shopId : ""} />
        ) : (
          <AccountsDue filter={tab} shopId={isPlatform ? shopId : ""} withinDays={withinDays} setWithinDays={setWithinDays} manage={manage} isCustomer={isCustomer} />
        )}
      </section>

      {settingsOpen && <ReminderSettingsDialog shopId={isPlatform ? shopId : undefined} onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

function AccountsDue({ filter, shopId, withinDays, setWithinDays, manage, isCustomer }) {
  const { t, locale } = useI18n();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [remind, setRemind] = useState(null);
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);
  const dues = useDues({ filter, shopId, withinDays, search, page, limit: 20 });
  const list = dues.data?.accounts || [];
  const money = (v) => formatMoney(v, locale);

  return (
    <>
      {!isCustomer && (
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 sm:flex-row sm:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("khata.list.search")} className={`${controlClass} border-border pl-10`} />
          </label>
          {filter === "upcoming" && (
            <label className="aq-field">
              <span className="aq-field-label">{t("collections.dues.within")}</span>
              <select value={withinDays} onChange={(e) => setWithinDays(Number(e.target.value))} className={`${controlClass} w-28 border-border`}>
                {[3, 7, 15, 30].map((d) => (
                  <option key={d} value={d}>
                    {t("collections.dues.days", { count: d })}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      {dues.error && (
        <div className="p-4">
          <ErrorBanner error={dues.error} onRetry={() => dues.refetch()} />
        </div>
      )}
      {dues.isPending ? (
        <SkeletonRows />
      ) : list.length === 0 && !dues.error ? (
        <EmptyState icon="badgeCheck" title={t(`collections.dues.empty.${filter}`)} />
      ) : (
        <ul aria-busy={dues.isFetching} className="divide-y divide-border">
          {list.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:gap-4">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <Link href={khataHref.account(a.id)} className="truncate font-semibold hover:text-primary">
                    {isCustomer ? a.shop?.name : a.name}
                  </Link>
                  {a.balance.overdue > 0 ? (
                    <Badge tone="danger">{t("khata.status.overdueDays", { days: a.balance.overdueDays })}</Badge>
                  ) : (
                    a.balance.nextDueDate && <Badge tone="warning">{t("collections.dues.dueOn", { date: formatDate(a.balance.nextDueDate, locale) })}</Badge>
                  )}
                </p>
                {!isCustomer && <p className="truncate text-xs text-muted">{[a.phone, a.village].filter(Boolean).join(" · ") || t("collections.dues.noPhone")}</p>}
                {a.lastReminder && (
                  <p className="flex items-center gap-1.5 text-xs text-muted">
                    <Icon name={CHANNEL_ICON[a.lastReminder.channel]} size={12} />
                    {t("collections.dues.lastReminder", { date: formatDate(a.lastReminder.at, locale, true), status: t(`collections.reminderStatus.${a.lastReminder.status}`) })}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between gap-4 md:justify-end">
                <span className="text-right">
                  <span className="block font-mono text-sm font-bold tabular-nums text-danger">{money(a.balance.outstanding)}</span>
                  {a.balance.overdue > 0 && a.balance.overdue !== a.balance.outstanding && <span className="block text-xs text-muted">{t("collections.dues.ofWhichOverdue", { amount: money(a.balance.overdue) })}</span>}
                </span>
                {manage && (
                  <Button size="sm" icon="bell" onClick={() => setRemind(a)}>
                    {t("collections.send.action")}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination pagination={dues.data?.pagination} onPageChange={setPage} disabled={dues.isPlaceholderData} />
      {remind && <SendReminderDialog account={remind} onClose={() => setRemind(null)} />}
    </>
  );
}

function OrdersDue({ shopId }) {
  const { t, locale } = useI18n();
  const dues = useDues({ shopId, limit: 1 });
  if (dues.isPending) return <SkeletonRows />;
  if (dues.error) return <div className="p-4"><ErrorBanner error={dues.error} onRetry={() => dues.refetch()} /></div>;
  const orders = dues.data.orders;
  if (!orders.length) return <EmptyState icon="badgeCheck" title={t("collections.dues.empty.orders")} />;
  return (
    <ul className="divide-y divide-border">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={orderHref.details(o.id)} className="flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-surface-muted/40 sm:flex-row sm:items-center sm:justify-between">
            <span className="min-w-0">
              <span className="font-mono text-sm font-semibold">#{o.orderNumber}</span>
              <span className="ml-2 text-sm">{o.contactName}</span>
              <span className="block text-xs text-muted">
                {formatDate(o.createdAt, locale, true)} · {t(`orders.paymentStatus.${o.paymentStatus}`)} · {t(`orders.status.${o.status}`)}
              </span>
            </span>
            <span className="font-mono text-sm font-bold tabular-nums text-danger">{formatMoney(o.amountDue, locale)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ReminderLog({ shopId }) {
  const { t, locale } = useI18n();
  const [filters, setFilters] = useState({ status: "", channel: "" });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const reminders = useReminders({ ...filters, shopId, page, limit: 20 });
  const list = reminders.data?.reminders || [];
  const set = (k) => (e) => {
    setFilters((f) => ({ ...f, [k]: e.target.value }));
    setPage(1);
  };
  return (
    <>
      <div className="flex flex-wrap gap-3 border-b border-border bg-surface-muted/60 p-4">
        <select aria-label={t("collections.log.allChannels")} value={filters.channel} onChange={set("channel")} className={`${controlClass} w-44 border-border`}>
          <option value="">{t("collections.log.allChannels")}</option>
          {CHANNELS.map((c) => <option key={c} value={c}>{t(`collections.channel.${c}`)}</option>)}
        </select>
        <select aria-label={t("collections.log.allStatuses")} value={filters.status} onChange={set("status")} className={`${controlClass} w-44 border-border`}>
          <option value="">{t("collections.log.allStatuses")}</option>
          {REMINDER_STATUSES.map((s) => <option key={s} value={s}>{t(`collections.reminderStatus.${s}`)}</option>)}
        </select>
      </div>
      {reminders.error && <div className="p-4"><ErrorBanner error={reminders.error} onRetry={() => reminders.refetch()} /></div>}
      {reminders.isPending ? (
        <SkeletonRows />
      ) : list.length === 0 ? (
        <EmptyState icon="bell" title={t("collections.log.empty")} />
      ) : (
        <ul className="divide-y divide-border">
          {list.map((r) => (
            <li key={r.id} className="px-4 py-3">
              <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id} className="flex w-full flex-col gap-1 text-left sm:flex-row sm:items-center sm:gap-4">
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <Icon name={CHANNEL_ICON[r.channel]} className="text-primary" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{r.account?.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {r.recipient} · {t(`collections.reason.${r.reason}`)} · {r.sentBy ? r.sentBy.name : t("collections.log.auto")}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-3 text-xs text-muted">
                  {formatDate(r.createdAt, locale, true)}
                  <Badge tone={REMINDER_TONE[r.status]}>{t(`collections.reminderStatus.${r.status}`)}</Badge>
                </span>
              </button>
              {open === r.id && (
                <div className="mt-2 space-y-1 pl-7">
                  <pre className="whitespace-pre-wrap rounded-theme bg-surface-muted p-3 font-sans text-sm">{r.message}</pre>
                  {r.error && <p className="text-xs text-danger">{r.error}</p>}
                  {r.deliveredAt && <p className="text-xs text-muted">{t("collections.log.deliveredAt", { date: formatDate(r.deliveredAt, locale, true) })}</p>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pagination pagination={reminders.data?.pagination} onPageChange={setPage} disabled={reminders.isPlaceholderData} />
    </>
  );
}

function Stat({ icon, label, value, sub, tone = "" }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
        <Icon name={icon} size={14} />
        {label}
      </dt>
      <dd className={`mt-1 font-heading text-lg font-bold tabular-nums ${tone}`}>{value}</dd>
      {sub && <dd className="text-xs text-muted">{sub}</dd>}
    </div>
  );
}
