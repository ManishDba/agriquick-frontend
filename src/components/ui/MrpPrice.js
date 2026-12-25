"use client";

import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";

/** "20% OFF" ka chhota nishaan. 1% se kam ho to kuch nahi */
export function OffBadge({ percent, className = "" }) {
  const { t } = useI18n();
  if (!(percent >= 1)) return null;
  return <span className={`inline-block whitespace-nowrap rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground ${className}`}>{t("common.offPercent", { percent })}</span>;
}

/** "MRP ₹300" kata hua (screen reader "MRP" ke saath padhta hai). mrp null = chhoot nahi: kuch nahi */
export function MrpStrike({ mrp, className = "" }) {
  const { t, locale } = useI18n();
  if (mrp == null) return null;
  return (
    <span className={`whitespace-nowrap text-xs text-muted ${className}`}>
      {t("common.mrp")} <s className="tabular-nums">{formatMoney(mrp, locale)}</s>
    </span>
  );
}
