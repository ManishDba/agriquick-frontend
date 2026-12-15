"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SegmentedControl, SkeletonRows, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useMarkAllRead, useMarkRead, useMarkUnread, useNotificationHistory } from "../hooks/useNotifications";
import { CATEGORIES, CATEGORY_ICON } from "../config/notificationOptions";
import { notificationsHref, NOTIFICATION_SETTINGS_HIDDEN_ROLES } from "../config/navigation";
import { notificationText } from "../utils/text";

const PAGE_SIZE = 20;
// Settings jaisa: har role ko apni shreniyan (khata sirf customer)
const SCOPE_CATEGORIES = { self: CATEGORIES, shop: CATEGORIES.filter((c) => c !== "khata"), platform: CATEGORIES.filter((c) => c !== "khata") };

// Notification center: saari app suchnayein (itihaas), sab / na padhi, shreni filter, padha / na padha, sab padha.
export default function NotificationCenter() {
  const { t, locale } = useI18n();
  const { user, hasRole } = useAuth();
  const router = useRouter();
  const notify = useNotify();
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const history = useNotificationHistory({ status, category, page, limit: PAGE_SIZE });
  const markRead = useMarkRead();
  const markUnread = useMarkUnread();
  const markAll = useMarkAllRead();
  const list = history.data?.notifications || [];
  const unread = history.data?.unread || 0;
  const categories = SCOPE_CATEGORIES[user?.role?.scope] || CATEGORIES;

  const pick = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const open = (n) => {
    if (!n.readAt) markRead.mutate(n.id);
    if (n.link) router.push(n.link);
  };
  const toggle = (n) => (n.readAt ? markUnread : markRead).mutate(n.id, { onError: (err) => notify.error(err) });
  const readAll = () =>
    markAll.mutate(category || undefined, {
      onSuccess: (d) => notify.success(t("notifications.center.markedAll", { count: d.updated })),
      onError: (err) => notify.error(err),
    });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("notifications.center.title")}
        description={unread ? t("notifications.center.unreadCount", { count: unread }) : t("notifications.center.description")}
        actions={
          <>
            {unread > 0 && (
              <Button size="sm" variant="secondary" icon="badgeCheck" loading={markAll.isPending} onClick={readAll}>
                {t("notifications.markAll")}
              </Button>
            )}
            {!hasRole(...NOTIFICATION_SETTINGS_HIDDEN_ROLES) && (
              <Link
                href={notificationsHref.settings}
                className="inline-flex items-center gap-1.5 rounded-theme border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary"
              >
                <Icon name="settings" size={14} />
                {t("notifications.settings.title")}
              </Link>
            )}
          </>
        }
      />

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedControl
            label={t("notifications.center.show")}
            value={status}
            onChange={pick(setStatus)}
            options={[
              { value: "", label: t("notifications.center.all") },
              { value: "unread", label: t("notifications.center.unread") },
              { value: "read", label: t("notifications.center.read") },
            ]}
          />
          {/* Shreni: mobile par sarakne wali chips */}
          <div role="radiogroup" aria-label={t("notifications.center.category")} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:pb-0">
            {["", ...categories].map((c) => {
              const active = category === c;
              return (
                <button
                  key={c || "all"}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => pick(setCategory)(c)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-muted hover:text-text"
                  }`}
                >
                  {c && <Icon name={CATEGORY_ICON[c]} size={14} />}
                  {c ? t(`notifications.category.${c}`) : t("notifications.center.allCategories")}
                </button>
              );
            })}
          </div>
        </div>

        {history.error && (
          <div className="p-4">
            <ErrorBanner error={history.error} onRetry={() => history.refetch()} />
          </div>
        )}
        {history.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !history.error ? (
          <EmptyState icon="bell" title={t("notifications.center.emptyTitle")} message={status || category ? t("notifications.center.emptyFiltered") : t("notifications.empty")} />
        ) : (
          <ul aria-busy={history.isFetching} className={`divide-y divide-border ${history.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((n) => {
              const title = notificationText(n, "title", { t, locale });
              const body = notificationText(n, "body", { t, locale });
              return (
                <li key={n.id} className={`flex items-start gap-3 px-3 py-3 sm:px-4 ${n.readAt ? "" : "bg-surface-tint/50"}`}>
                  <span
                    aria-hidden
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${n.readAt ? "bg-surface-muted text-muted" : "bg-primary text-primary-foreground"}`}
                  >
                    <Icon name={CATEGORY_ICON[n.category] || "bell"} size={18} />
                  </span>
                  <button type="button" onClick={() => open(n)} className="min-w-0 flex-1 text-left">
                    <span className={`block text-sm ${n.readAt ? "font-medium" : "font-bold"}`}>
                      {!n.readAt && <span className="sr-only">{t("notifications.center.unread")}: </span>}
                      {title}
                    </span>
                    {body && <span className="mt-0.5 block whitespace-pre-line text-sm text-muted">{body}</span>}
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      {formatDate(n.createdAt, locale, true)}
                      {n.category && <span>· {t(`notifications.category.${n.category}`)}</span>}
                    </span>
                  </button>
                  <Button
                    size="icon"
                    variant="ghost"
                    icon={n.readAt ? "eye" : "badgeCheck"}
                    aria-label={n.readAt ? t("notifications.center.markUnread") : t("notifications.center.markRead")}
                    title={n.readAt ? t("notifications.center.markUnread") : t("notifications.center.markRead")}
                    loading={(markRead.isPending && markRead.variables === n.id) || (markUnread.isPending && markUnread.variables === n.id)}
                    onClick={() => toggle(n)}
                  />
                </li>
              );
            })}
          </ul>
        )}
        <Pagination pagination={history.data?.pagination} onPageChange={setPage} disabled={history.isPlaceholderData} />
      </section>
    </div>
  );
}
