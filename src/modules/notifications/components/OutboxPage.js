"use client";

import { useState } from "react";
import { Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useDeliveries, useRetryDelivery } from "../hooks/useNotifications";
import { CATEGORIES, CHANNEL_ICON, DELIVERY_STATUSES, DELIVERY_TONE } from "../config/notificationOptions";

const PAGE_SIZE = 20;
const EMPTY = { status: "", channel: "", category: "", shopId: "" };
const EXTERNAL = ["EMAIL", "SMS", "WHATSAPP"];

// Bahar gaye sandesh (EMAIL / SMS / WhatsApp): haalat, koshishein, galti; FAILED ko dobara bhejna.
// Shop admin apni shop ke, super admin sab (shop filter). OTP ka text kabhi nahi dikhta.
export default function OutboxPage() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const notify = useNotify();
  const isPlatform = user.role.scope === "platform";
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const deliveries = useDeliveries({ ...filters, page, limit: PAGE_SIZE });
  const retry = useRetryDelivery();
  const list = deliveries.data?.deliveries || [];
  const summary = deliveries.data?.summary;
  const hasFilters = Object.values(filters).some(Boolean);

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const select = (key, allLabel, options) => (
    <select aria-label={allLabel} value={filters[key]} onChange={(e) => setFilter(key)(e.target.value)} className={`${controlClass} border-border lg:w-44`}>
      <option value="">{allLabel}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
  const doRetry = (d) =>
    retry.mutate(d.id, {
      onSuccess: (res) => (res.delivery.status === "FAILED" ? notify.error(t("notifications.outbox.retryFailed")) : notify.success(t("notifications.outbox.retried"))),
      onError: (err) => notify.error(err),
    });

  return (
    <div className="space-y-5">
      <PageHeader title={t("notifications.outbox.title")} description={t("notifications.outbox.description")} />

      {summary && (
        <div className="flex flex-wrap gap-2">
          {DELIVERY_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter("status")(filters.status === s ? "" : s)}
              aria-pressed={filters.status === s}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${filters.status === s ? "border-primary bg-surface-tint text-primary" : "border-border bg-surface hover:border-primary"}`}
            >
              {t(`notifications.outbox.status.${s}`)}
              <span className="font-mono tabular-nums">{summary[s]}</span>
            </button>
          ))}
        </div>
      )}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          {select(
            "channel",
            t("notifications.outbox.allChannels"),
            EXTERNAL.map((c) => ({ value: c, label: t(`notifications.channel.${c}`) })),
          )}
          {select(
            "category",
            t("notifications.center.allCategories"),
            CATEGORIES.map((c) => ({ value: c, label: t(`notifications.category.${c}`) })),
          )}
          {select(
            "status",
            t("notifications.outbox.allStatuses"),
            DELIVERY_STATUSES.map((s) => ({ value: s, label: t(`notifications.outbox.status.${s}`) })),
          )}
          {hasFilters && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setFilters(EMPTY);
                setPage(1);
              }}
            >
              {t("notifications.outbox.clear")}
            </Button>
          )}
        </div>

        {deliveries.error && (
          <div className="p-4">
            <ErrorBanner error={deliveries.error} onRetry={() => deliveries.refetch()} />
          </div>
        )}
        {deliveries.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !deliveries.error ? (
          <EmptyState icon="send" title={t("notifications.outbox.emptyTitle")} message={t(hasFilters ? "notifications.outbox.emptyFiltered" : "notifications.outbox.emptyMessage")} />
        ) : (
          <ul aria-busy={deliveries.isFetching} className={`divide-y divide-border ${deliveries.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((d) => (
              <li key={d.id} className="px-4 py-3">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
                  <span aria-hidden className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-muted md:flex">
                    <Icon name={CHANNEL_ICON[d.channel]} size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <Badge tone={DELIVERY_TONE[d.status]}>{t(`notifications.outbox.status.${d.status}`)}</Badge>
                      <Badge tone="neutral">
                        <Icon name={CHANNEL_ICON[d.channel]} size={12} />
                        {t(`notifications.channel.${d.channel}`)}
                      </Badge>
                      {d.sensitive && (
                        <Badge tone="info">
                          <Icon name="lock" size={12} />
                          {t("notifications.outbox.sensitive")}
                        </Badge>
                      )}
                      <span className="truncate text-sm font-semibold">{d.subject || d.event}</span>
                    </p>
                    <p className="truncate text-xs text-muted">
                      <span className="font-mono">{d.recipient}</span>
                      {d.user && <span> · {d.user.name}</span>}
                      <span> · {formatDate(d.createdAt, locale, true)}</span>
                      <span> · {t("notifications.outbox.attempts", { count: d.attempts, max: d.maxAttempts })}</span>
                    </p>
                    {d.lastError && d.status !== "SENT" && d.status !== "DELIVERED" && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-danger">
                        <Icon name="alert" size={12} />
                        {d.lastError}
                        {d.status === "QUEUED" && d.nextAttemptAt && <span className="text-muted"> · {t("notifications.outbox.nextAt", { time: formatDate(d.nextAttemptAt, locale, true) })}</span>}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 md:justify-end">
                    {d.body && (
                      <Button size="sm" variant="ghost" icon={open === d.id ? "chevronDown" : "eye"} aria-expanded={open === d.id} onClick={() => setOpen(open === d.id ? null : d.id)}>
                        {t("notifications.outbox.message")}
                      </Button>
                    )}
                    {d.retryable && (
                      <Button size="sm" variant="secondary" icon="refresh" loading={retry.isPending && retry.variables === d.id} onClick={() => doRetry(d)}>
                        {t("notifications.outbox.retry")}
                      </Button>
                    )}
                  </div>
                </div>
                {open === d.id && d.body && <p className="mt-2 whitespace-pre-line rounded-theme bg-surface-muted p-3 text-sm">{d.body}</p>}
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={deliveries.data?.pagination} onPageChange={setPage} disabled={deliveries.isPlaceholderData} />
      </section>
    </div>
  );
}
