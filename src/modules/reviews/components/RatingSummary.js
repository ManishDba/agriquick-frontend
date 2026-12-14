"use client";

import { useI18n } from "@/i18n";
import { StarRating } from "./Stars";

/**
 * Product ki rating ka saar: bada average + tare + ginti, aur 5 se 1 tak baant (bar).
 * onPick(rating) diya ho to bar par click = us rating ka filter (active = chuna hua).
 */
export default function RatingSummary({ summary, active, onPick }) {
  const { t } = useI18n();
  const { average = 0, count = 0, distribution = {} } = summary || {};
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
      <div className="flex flex-col items-start gap-1 sm:items-center sm:text-center">
        <p className="font-heading text-4xl font-bold tabular-nums">{count ? average.toFixed(1) : "–"}</p>
        <StarRating value={average} size="md" />
        <p className="text-xs text-muted">{count ? t("reviews.summary.basedOn", { count }) : t("reviews.summary.none")}</p>
      </div>
      <ul className="flex-1 space-y-1.5" aria-label={t("reviews.summary.breakdown")}>
        {[5, 4, 3, 2, 1].map((n) => {
          const c = distribution[n] || 0;
          const pct = count ? Math.round((c / count) * 100) : 0;
          const row = (
            <>
              <span className="w-8 shrink-0 text-xs font-semibold tabular-nums">{n}★</span>
              <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
              </span>
              <span className="w-10 shrink-0 text-right text-xs tabular-nums text-muted">{c}</span>
            </>
          );
          return (
            <li key={n}>
              {onPick ? (
                <button
                  type="button"
                  onClick={() => onPick(active === n ? null : n)}
                  aria-pressed={active === n}
                  aria-label={t("reviews.summary.filterBy", { rating: n, count: c })}
                  disabled={!c && active !== n}
                  className={`flex w-full items-center gap-2 rounded-theme px-1.5 py-0.5 transition-colors disabled:opacity-50 ${active === n ? "bg-surface-tint" : "hover:bg-surface-muted"}`}
                >
                  {row}
                </button>
              ) : (
                <span className="flex items-center gap-2 px-1.5 py-0.5">{row}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
