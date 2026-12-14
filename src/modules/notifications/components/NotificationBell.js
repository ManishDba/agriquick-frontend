"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useMarkAllRead, useMarkRead, useNotificationList, useUnreadCount } from "../hooks/useNotifications";

/**
 * Header ki bell: na padhi suchnaon ki ginti; click par aakhri 10. Suchna par click -> padhi + uske page par.
 * Text type + data se user ki bhasha mein (notifications.types.*), na mile to backend ka English title.
 */
export default function NotificationBell() {
  const { t, locale } = useI18n();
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

  // Jaani hui wajah (reassigned...) anuvaad se, partner ki likhi wajah waise hi
  const reasonText = (reason) => {
    if (!reason) return "";
    const key = `notifications.reason.${reason}`;
    const value = t(key);
    return value === key ? reason : value;
  };
  // Pehle haalat-wise (jaise delivery.status -> ARRIVING), phir type ka aam text, phir backend ka English
  const text = (n, part) => {
    const params = { ...n.data, reason: reasonText(n.data?.reason) };
    const keys = [n.data?.status ? `notifications.types.${n.type}.${n.data.status}.${part}` : null, `notifications.types.${n.type}.${part}`].filter(Boolean);
    for (const key of keys) {
      const value = t(key, params);
      if (value !== key && typeof value === "string") return value;
    }
    return part === "title" ? n.title : n.body;
  };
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
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border text-text transition-colors hover:bg-surface-muted"
      >
        <Icon name="bell" />
        {unread > 0 && (
          <span aria-hidden className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-danger px-1 text-center text-[11px] font-bold leading-5 text-surface">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label={t("notifications.title")} className="absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-card border border-border bg-surface shadow-raised">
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
            <ul className="max-h-96 divide-y divide-border overflow-y-auto">
              {list.data.notifications.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => openItem(n)} className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted ${n.readAt ? "" : "bg-surface-tint/60"}`}>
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
        </div>
      )}
    </div>
  );
}
