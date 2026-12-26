"use client";

import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";

const valueText = (o, t, locale) => (o.discountType === "PERCENT" ? t("offers.percentOff", { value: o.discountValue }) : t("offers.flatOff", { amount: formatMoney(o.discountValue, locale) }));

/** Cart / checkout ke totals mein lagi chhoot ki line (<dl> ke andar). summary = cart.summary */
export function OfferRow({ summary }) {
  const { t, locale } = useI18n();
  const o = summary.offer;
  if (!o) return null;
  return (
    <div className="flex items-start justify-between gap-3 font-semibold text-success">
      <dt className="min-w-0">
        {t("offers.applied", { value: valueText(o, t, locale) })}
        <span className="block break-words text-xs font-normal">{[o.title, o.code].filter(Boolean).join(" · ")}</span>
      </dt>
      <dd className="shrink-0 font-mono tabular-nums">− {formatMoney(o.discount, locale)}</dd>
    </div>
  );
}

/** "₹200 aur jodein, 10% chhoot paayein" */
export function OfferHint({ summary }) {
  const { t, locale } = useI18n();
  const o = summary.nextOffer;
  if (!o) return null;
  return (
    <p className="flex items-start gap-2 rounded-theme bg-accent/15 px-3 py-2 text-sm">
      <Icon name="star" size={16} className="mt-0.5 shrink-0 text-accent" />
      {t("offers.addMore", { amount: formatMoney(o.needMore, locale), value: valueText(o, t, locale) })}
    </p>
  );
}
