"use client";

import { useSyncExternalStore } from "react";
import { Button, controlClass, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { THERMAL_PAPERS, thermalPaperStore } from "../config/thermalPaper";
import { useThermalPrint } from "../hooks/useInvoiceQueries";

/** Thermal printer par bill. chooser: kaagaz (80 / 58 mm) chunna bhi; list mein sirf button (yaad wala kaagaz) */
export default function ThermalPrint({ invoice, size = "md", chooser = size !== "sm" }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const print = useThermalPrint();
  const paper = useSyncExternalStore(thermalPaperStore.subscribe, thermalPaperStore.getSnapshot, thermalPaperStore.getServerSnapshot);
  return (
    <div className="flex gap-2">
      <Button size={size} variant="secondary" icon="receipt" loading={print.isPending} onClick={() => print.mutate({ id: invoice.id, paper, t, locale }, { onError: (err) => notify.error(err) })}>
        {t("invoices.thermal.print")}
      </Button>
      {chooser && (
        <select aria-label={t("invoices.thermal.paper")} title={t("invoices.thermal.paper")} value={paper} onChange={(e) => thermalPaperStore.set(e.target.value)} className={`${controlClass} w-auto! border-border`}>
          {Object.keys(THERMAL_PAPERS)
            .reverse()
            .map((mm) => (
              <option key={mm} value={mm}>
                {mm} mm
              </option>
            ))}
        </select>
      )}
    </div>
  );
}
