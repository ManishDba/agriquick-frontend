"use client";

import { Icon, controlClass } from "@/components/ui";
import { useI18n } from "@/i18n";

/** Kis shop se khareedari: naam + shehar; ek se zyada shop ho to badal sakte hain */
export default function ShopSwitcher({ shop, shops, onChange }) {
  const { t } = useI18n();
  if (!shop) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 shadow-card">
      <span className="flex h-9 w-9 items-center justify-center rounded-theme bg-primary text-primary-foreground">
        <Icon name="store" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-muted">{t("cart.shop.label")}</p>
        <p className="truncate font-semibold">
          {shop.name}
          {shop.city && <span className="font-normal text-muted"> · {shop.city}</span>}
        </p>
      </div>
      {shops.length > 1 && (
        <label className="w-full sm:w-56">
          <span className="sr-only">{t("cart.shop.change")}</span>
          <select value={shop.id} onChange={(e) => onChange(Number(e.target.value))} className={`${controlClass} border-border`}>
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.city ? `${s.name} · ${s.city}` : s.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
