"use client";

import { Icon } from "@/components/ui";
import { isFeatureEnabled } from "@/config/features";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useActiveOffers } from "../api";

/** Customer: is shop ke chalu offers (catalog ke upar), sarakne wali patti */
export default function OffersStrip({ shopId }) {
  const { t, locale } = useI18n();
  const offers = useActiveOffers(shopId, { enabled: isFeatureEnabled("offers") && Boolean(shopId) });
  if (!offers.data?.length) return null;
  return (
    <section aria-label={t("offers.strip")} className="-mx-1 overflow-x-auto px-1">
      <ul className="flex gap-3">
        {offers.data.map((o) => (
          <li key={o.id} className="flex min-w-64 max-w-xs shrink-0 gap-3 rounded-card border border-accent bg-accent/15 p-3">
            <Icon name="star" size={20} className="mt-0.5 shrink-0 text-accent" />
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{o.title}</p>
              <p className="text-xs">
                {o.discountType === "PERCENT" ? t("offers.percentOff", { value: o.discountValue }) : t("offers.flatOff", { amount: formatMoney(o.discountValue, locale) })}
                {o.minOrderAmount > 0 && ` · ${t("offers.minOrder", { amount: formatMoney(o.minOrderAmount, locale) })}`}
              </p>
              {o.code && <p className="mt-1 font-mono text-xs font-bold">{t("offers.useCode", { code: o.code })}</p>}
              <p className="text-[11px] text-muted">{t("offers.till", { date: formatDate(o.endsAt, locale) })}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
