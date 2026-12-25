"use client";

import { Button, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useAuth } from "@/modules/auth";
import { useInvoicePdf } from "../hooks/useInvoiceQueries";
import ThermalPrint from "./ThermalPrint";

/** Print (A4 PDF naye tab mein) + Download PDF + thermal (dukaan / platform; customer ko nahi) */
export default function InvoiceActions({ invoice, size = "md" }) {
  const { t } = useI18n();
  const notify = useNotify();
  const { user } = useAuth();
  const pdf = useInvoicePdf();
  const run = (mode) => pdf.mutate({ invoice, mode }, { onError: (err) => notify.error(err) });
  const busy = (mode) => pdf.isPending && pdf.variables?.mode === mode;
  return (
    <div className="flex flex-wrap gap-2">
      <Button size={size} variant="secondary" icon="printer" loading={busy("print")} disabled={pdf.isPending} onClick={() => run("print")}>
        {t("invoices.print")}
      </Button>
      <Button size={size} icon="download" loading={busy("download")} disabled={pdf.isPending} onClick={() => run("download")}>
        {t("invoices.download")}
      </Button>
      {user && user.role.scope !== "self" && <ThermalPrint invoice={invoice} size={size} />}
    </div>
  );
}
