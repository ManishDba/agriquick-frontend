"use client";

import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { TRACK_STEPS, statusKey } from "../config/orderOptions";

/**
 * Order kahan tak pahuncha: kadam (pickup / delivery ke alag), har kadam kab hua (itihaas se).
 * Cancel hua to jahan tak pahuncha tha wahan tak + "Cancelled".
 * Mobile par upar se neeche, badi screen par baayen se daayen.
 */
export default function OrderTracker({ order }) {
  const { t, locale } = useI18n();
  const at = Object.fromEntries(order.history.map((h) => [h.toStatus, h.at]));
  const cancelled = order.status === "CANCELLED";
  const all = TRACK_STEPS[order.fulfillment];
  // Cancel se pehle aakhri status (itihaas se)
  const lastBefore = cancelled ? [...order.history].reverse().find((h) => h.toStatus === "CANCELLED")?.fromStatus : order.status;
  const reached = all.indexOf(lastBefore);
  const steps = cancelled ? [...all.slice(0, reached + 1), "CANCELLED"] : all;

  return (
    <ol className="flex flex-col gap-0 sm:flex-row sm:gap-2" aria-label={t("orders.detail.tracking")}>
      {steps.map((step, i) => {
        const done = step === "CANCELLED" || i <= reached;
        const current = cancelled ? step === "CANCELLED" : i === reached;
        const dot = step === "CANCELLED" ? "bg-danger text-surface" : done ? "bg-primary text-primary-foreground" : "border-2 border-border bg-surface text-muted";
        const line = i < steps.length - 1 && (cancelled || i < reached) ? "bg-primary" : "bg-border";
        return (
          <li key={step} className="relative flex flex-1 gap-3 pb-5 sm:flex-col sm:items-center sm:pb-0 sm:text-center" aria-current={current ? "step" : undefined}>
            {i < steps.length - 1 && (
              <span aria-hidden className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 sm:left-[calc(50%+1.25rem)] sm:top-[15px] sm:h-0.5 sm:w-[calc(100%-2.5rem)] ${line}`} />
            )}
            <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${dot} ${current ? "ring-4 ring-primary/20" : ""}`}>
              <Icon name={step === "CANCELLED" ? "close" : done ? "badgeCheck" : "package"} size={16} />
            </span>
            <span className="min-w-0 sm:mt-2">
              <span className={`block text-sm font-semibold ${done ? "" : "text-muted"}`}>{t(statusKey(step, order.fulfillment))}</span>
              {at[step] && <span className="block text-xs text-muted">{formatDate(at[step], locale, true)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
