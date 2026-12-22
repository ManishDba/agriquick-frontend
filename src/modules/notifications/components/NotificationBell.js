"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useMarkAllRead, useMarkRead, useNotificationList, useUnreadCount } from "../hooks/useNotifications";
import { notificationsHref, NOTIFICATION_SETTINGS_HIDDEN_ROLES } from "../config/navigation";
import { useAuth } from "@/modules/auth";
import { notificationText } from "../utils/text";
import { SheetBackdrop, SheetHandle, sheetClass } from "@/components/mobile/Sheet";

/**
 * Header ki bell: na padhi suchnaon ki ginti; click par aakhri 10. Suchna par click -> padhi + uske page par.
 * Text backend ke template se dono bhashaon mein (content), purani suchna ke liye anuvaad (utils/text).
 * Neeche: sab suchnayein (notification center) + settings.
 */
export default function NotificationBell({ onBrand = false } = {}) {
  const { t, locale } = useI18n();
  const { hasRole } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const count = useUnreadCount();
  const list = useNotificationList({ enabled: open });
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const unread = count.data || 0;
  const prev = useRef(unread);

  // Nayi suchna aayi -> jude pages (deliveries, assignments) bhi taaze
  useEffect(() => {
    if (unread > prev.current) queryClient.invalidateQueries({ queryKey: ["delivery"] });
    prev.current = unread;
  }, [unread, queryClient]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const text = (n, part) => notificationText(n, part, { t, locale });
  const openItem = (n) => {
    if (!n.readAt) markRead.mutate(n.id);
    setOpen(false);
    if (n.link) router.push(n.link);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unread ? t("notifications.labelCount", { count: unread }) : t("notifications.label")}
        className={`relative flex h-11 w-11 touch-manipulation items-center justify-center rounded-full transition-colors active:scale-95 ${onBrand ? "text-primary-foreground hover:bg-primary-foreground/10 md:text-text md:hover:bg-surface-muted" : "text-text hover:bg-surface-muted"}`}
      >
        <Icon name="bell" />
        {unread > 0 && (
          <span aria-hidden className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-danger px-1 text-center text-[11px] font-bold leading-5 text-surface">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && <SheetBackdrop onClose={() => setOpen(false)} label={t("common.close")} />}
      {open && (
        <div role="dialog" aria-label={t("notifications.title")} className={sheetClass("sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-[22rem]")}>
          <SheetHandle />
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="font-semibold">{t("notifications.title")}</p>
            {unread > 0 && (
              <button type="button" onClick={() => markAll.mutate()} className="text-xs font-semibold text-primary hover:underline">
                {t("notifications.markAll")}
              </button>
            )}
          </div>
          {list.isPending ? (
            <p className="m-4 h-16 animate-pulse rounded-theme bg-surface-muted" />
          ) : !list.data?.notifications.length ? (
            <p className="px-4 py-8 text-center text-sm text-muted">{t("notifications.empty")}</p>
          ) : (
            <ul className="max-h-[calc(85dvh-8.5rem)] divide-y divide-border overflow-y-auto overscroll-contain sm:max-h-96">
              {list.data.notifications.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openItem(n)}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted ${n.readAt ? "" : "bg-surface-tint/60"}`}
                  >
                    <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-primary"}`} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{text(n, "title")}</span>
                      {text(n, "body") && <span className="block text-xs text-muted">{text(n, "body")}</span>}
                      <span className="block text-[11px] text-muted">{formatDate(n.createdAt, locale, true)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
            <Link href={notificationsHref.center} onClick={() => setOpen(false)} className="text-sm font-semibold text-primary hover:underline">
              {t("notifications.viewAll")}
            </Link>
            {!hasRole(...NOTIFICATION_SETTINGS_HIDDEN_ROLES) && (
              <Link
                href={notificationsHref.settings}
                onClick={() => setOpen(false)}
                aria-label={t("notifications.settings.title")}
                title={t("notifications.settings.title")}
                className="rounded-theme p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-text"
              >
                <Icon name="settings" size={16} />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
