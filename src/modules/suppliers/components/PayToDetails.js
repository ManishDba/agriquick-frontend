"use client";

import { Button, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";

/** Ek jaankari + "Copy" (bank / UPI app mein chipkane ke liye) */
export function CopyRow({ label, value }) {
  const { t } = useI18n();
  const notify = useNotify();
  if (!value) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      notify.success(t("suppliers.payTo.copied", { name: label }));
    } catch {
      notify.error(t("suppliers.payTo.copyFailed"));
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="break-all font-mono text-sm font-semibold">{value}</dd>
      </div>
      <Button size="sm" variant="ghost" onClick={copy} aria-label={`${t("suppliers.payTo.copy")}: ${label}`}>
        {t("suppliers.payTo.copy")}
      </Button>
    </div>
  );
}

export function BankRows({ supplier: s }) {
  const { t } = useI18n();
  return (
    <dl className="divide-y divide-border">
      <CopyRow label={t("suppliers.form.accountHolder")} value={s.accountHolder} />
      <CopyRow label={t("suppliers.form.accountNumber")} value={s.accountNumber} />
      <CopyRow label={t("suppliers.form.ifsc")} value={s.ifsc} />
      <CopyRow label={t("suppliers.form.bankName")} value={s.bankName} />
    </dl>
  );
}
