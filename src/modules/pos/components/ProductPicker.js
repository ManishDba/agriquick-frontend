"use client";

import { EmptyState, ErrorBanner, MrpStrike, OffBadge, SkeletonRows, Thumb } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatMoney, formatQty } from "@/lib/format";

/** Haath se chunna: khoj ke nateeje, ya khoj khaali ho to zyada bikne wale. Poora card button hai (bada nishaana) */
export default function ProductPicker({ query, searching, inCart, onPick }) {
  const { t, locale } = useI18n();
  const list = query.data || [];
  if (query.error) return <ErrorBanner error={query.error} onRetry={() => query.refetch()} />;
  if (query.isPending) return <SkeletonRows rows={4} />;
  if (!list.length) return <EmptyState icon="package" title={t("pos.noResults")} message={t(searching ? "pos.noResultsHint" : "pos.noProductsHint")} />;
  return (
    <ul className={`grid grid-cols-1 gap-2 sm:grid-cols-2 2xl:grid-cols-3 ${query.isPlaceholderData ? "opacity-60" : ""}`} aria-label={t(searching ? "pos.results" : "pos.popular")}>
      {list.map((p) => {
        const out = p.available <= 0 && !p.allowNegative;
        const count = inCart(p.variantId);
        return (
          <li key={p.variantId}>
            <button
              type="button"
              disabled={out}
              onClick={() => onPick(p)}
              className="flex h-full min-h-16 w-full touch-manipulation items-center gap-3 rounded-card border border-border bg-surface p-3 text-left shadow-card transition-[border-color,transform] hover:border-primary active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Thumb url={p.image} icon="package" size={44} />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-semibold leading-snug">{p.name}</span>
                <span className="block truncate text-xs text-muted">{p.pack}</span>
                {p.mrp != null && (
                  <span className="flex items-center gap-1.5">
                    <MrpStrike mrp={p.mrp} />
                    <OffBadge percent={p.offPercent} />
                  </span>
                )}
                <span className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-mono font-bold tabular-nums">{formatMoney(p.price, locale)}</span>
                  <span className={`whitespace-nowrap text-xs ${out ? "font-semibold text-danger" : "text-muted"}`}>{out ? t(p.expired > 0 ? "pos.onlyExpired" : "pos.outOfStock") : t("pos.left", { value: formatQty(p.available, locale) })}</span>
                </span>
              </span>
              {count > 0 && <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground tabular-nums">{count}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
