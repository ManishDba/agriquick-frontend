"use client";

import { Button, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useReceipt } from "../hooks/usePaymentQueries";

/** Receipt: print (naye tab mein PDF) + download. Sirf SUCCESS records ki receipt hoti hai. */
export default function ReceiptButtons({ payment }) {
  const { t } = useI18n();
  const notify = useNotify();
  const receipt = useReceipt();
  if (payment.status !== "SUCCESS") return null;
  const run = (mode) => receipt.mutate({ payment, mode }, { onError: (err) => notify.error(err) });
  const busy = (mode) => receipt.isPending && receipt.variables?.mode === mode;
  return (
    <span className="inline-flex gap-1">
      <Button
        size="icon"
        variant="ghost"
        icon="printer"
        aria-label={t("payments.receipt.print", { number: payment.number })}
        title={t("payments.receipt.print", { number: payment.number })}
        loading={busy("print")}
        disabled={receipt.isPending}
        onClick={() => run("print")}
      />
      <Button
        size="icon"
        variant="ghost"
        icon="download"
        aria-label={t("payments.receipt.download", { number: payment.number })}
        title={t("payments.receipt.download", { number: payment.number })}
        loading={busy("download")}
        disabled={receipt.isPending}
        onClick={() => run("download")}
      />
    </span>
  );
}
