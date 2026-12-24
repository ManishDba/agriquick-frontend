"use client";

import { Button, Icon, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useReturnReceipt } from "../hooks/useReturnQueries";

// Wapsi ke pages ke chhote hisse.

/**
 * Save fail hua: kisi khaane ki galti ho to screen us khaane par le jao (phone par toast neeche ke button ko dhak deta hai),
 * warna toast. Khaane ki galti = aria-invalid (Field) ya data-field-error.
 */
export const showFormError = (err, notify) =>
  setTimeout(() => {
    const field = err.errors && document.querySelector('main [aria-invalid="true"], main [data-field-error]');
    if (field) field.scrollIntoView({ behavior: "smooth", block: "center" });
    else notify.error(err);
  }, 50); // React galti dikha de, tab

/** Print (PDF naye tab mein) + download */
export function ReceiptActions({ type, record }) {
  const { t } = useI18n();
  const notify = useNotify();
  const receipt = useReturnReceipt();
  const run = (mode) => receipt.mutate({ type, record, mode }, { onError: notify.error });
  const busy = (mode) => receipt.isPending && receipt.variables?.mode === mode;
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" icon="printer" loading={busy("print")} disabled={receipt.isPending} onClick={() => run("print")}>
        {t("returns.receipt.print")}
      </Button>
      <Button variant="secondary" icon="download" loading={busy("download")} disabled={receipt.isPending} onClick={() => run("download")}>
        {t("returns.receipt.download")}
      </Button>
    </div>
  );
}

/** Maatra: − 2 + (seema ke andar). Seedha likh bhi sakte hain. */
export function Stepper({ value, max, onChange, label, whole = false }) {
  const { t } = useI18n();
  const n = Number(value) || 0;
  const set = (v) => onChange(String(Math.max(0, Math.min(max, Math.round(v * 1000) / 1000))));
  const btn = "flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-theme border border-border bg-surface text-text transition-colors hover:border-primary hover:text-primary disabled:opacity-40";
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1.5">
      <button type="button" className={btn} aria-label={t("returns.form.less")} disabled={n <= 0} onClick={() => set(n - 1)}>
        <Icon name="minus" size={18} />
      </button>
      <input
        type="text"
        inputMode={whole ? "numeric" : "decimal"}
        aria-label={label}
        value={value}
        placeholder="0"
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
        className="h-11 w-16 rounded-theme border border-border bg-surface text-center font-mono text-base tabular-nums outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      <button type="button" className={btn} aria-label={t("returns.form.more")} disabled={n >= max} onClick={() => set(n + 1)}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

export function SumRow({ label, value, strong = false }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${strong ? "border-t border-border pt-2 text-base font-bold" : "text-sm"}`}>
      <dt className={strong ? "" : "text-muted"}>{label}</dt>
      <dd className="font-mono tabular-nums">{value}</dd>
    </div>
  );
}

export function Notice({ tone = "info", icon = "alert", children }) {
  const cls = { info: "bg-surface-tint", warning: "bg-accent/25", danger: "bg-danger-container text-danger" }[tone];
  return (
    <div role="status" className={`flex items-start gap-2 rounded-theme px-3 py-2.5 text-sm ${cls}`}>
      <Icon name={icon} size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** "Batch B-12 · Exp 31 Mar 2027" ya "Bina batch" */
export function BatchText({ batchNumber, expiryDate }) {
  const { t, locale } = useI18n();
  if (!batchNumber) return <>{t("returns.noBatch")}</>;
  const date = expiryDate && new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { dateStyle: "medium" }).format(new Date(expiryDate));
  return (
    <>
      {t("returns.batch")} <span className="font-mono">{batchNumber}</span>
      {date && ` · ${t("returns.exp", { date })}`}
    </>
  );
}
