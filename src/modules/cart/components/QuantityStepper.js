"use client";

import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";

/** − maatra + (1 se max tak). busy mein band. */
export default function QuantityStepper({ value, max, onChange, busy = false, label }) {
  const { t } = useI18n();
  const btn =
    "flex h-9 w-9 items-center justify-center text-text transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-theme border border-border bg-surface" aria-busy={busy || undefined}>
      <button type="button" className={btn} aria-label={t("cart.decrease")} disabled={busy || value <= 1} onClick={() => onChange(value - 1)}>
        <Icon name="minus" size={16} />
      </button>
      <span className="min-w-9 px-1 text-center font-mono text-sm tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={btn} aria-label={t("cart.increase")} disabled={busy || value >= max} onClick={() => onChange(value + 1)}>
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}
