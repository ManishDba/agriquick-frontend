"use client";

import { Button, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useInvoicesPdf } from "../hooks/useInvoiceQueries";
import { BULK_PDF_MAX } from "../config/invoiceOptions";

/**
 * Shop admin / platform: filter ke saare bill (sirf is page ke nahi) ek PDF mein - print ya download.
 * Seema se zyada hon to button band + "filter lagayein".
 */
export default function BulkInvoiceActions({ filters, count, filtered, disabled }) {
  const { t } = useI18n();
  const notify = useNotify();
  const pdf = useInvoicesPdf();
  const tooMany = count > BULK_PDF_MAX;
  const busy = (mode) => pdf.isPending && pdf.variables?.mode === mode;
  const run = (mode) =>
    pdf.mutate({ filters, mode }, { onSuccess: () => mode === "download" && notify.success(t("invoices.bulk.done", { count })), onError: (err) => notify.error(err) });

  return (
    <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{t(filtered ? "invoices.bulk.matching" : "invoices.bulk.all", { count })}</p>
        <p className={`text-xs ${tooMany ? "text-danger" : "text-muted"}`}>{pdf.isPending ? t("invoices.bulk.making") : t(tooMany ? "invoices.bulk.tooMany" : "invoices.bulk.hint", { max: BULK_PDF_MAX })}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon="printer" loading={busy("print")} disabled={disabled || tooMany || pdf.isPending} onClick={() => run("print")}>
          {t("invoices.bulk.print")}
        </Button>
        <Button size="sm" icon="download" loading={busy("download")} disabled={disabled || tooMany || pdf.isPending} onClick={() => run("download")}>
          {t("invoices.bulk.download")}
        </Button>
      </div>
    </div>
  );
}
