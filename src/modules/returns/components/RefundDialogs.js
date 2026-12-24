"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, TextField, useNotify } from "@/components/ui";
import { REFERENCE_REQUIRED } from "@/modules/payments";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { useConfirmRefund, useRetryRefund } from "../hooks/useReturnQueries";
import SettlementFields, { emptySettlement, settlementBody } from "./SettlementFields";

const manualPending = (record) => record.refunds.filter((r) => r.status === "PENDING" && r.method !== "ONLINE");

/** Refund pakka karo: "haan, de diya" (UPI / bank / card: reference zaroori) ya "nahi diya" */
export function ConfirmRefundDialog({ record, outcome, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const confirm = useConfirmRefund();
  const [transactionId, setTransactionId] = useState("");
  const [note, setNote] = useState("");
  const pending = manualPending(record);
  const method = pending[0]?.method;
  const amount = formatMoney(pending.reduce((s, r) => s + r.amount, 0), locale);
  const paid = outcome === "SUCCESS";
  const { fields, rest } = formErrors(confirm.error, t);
  if (!method) return null;

  const submit = (e) => {
    e.preventDefault();
    confirm.mutate(
      { id: record.id, outcome, transactionId: paid ? transactionId.trim() || undefined : undefined, note: note.trim() || undefined },
      {
        onSuccess: () => {
          notify.success(t(paid ? "returns.refund.confirmed" : "returns.refund.markedFailed"));
          onClose();
        },
      }
    );
  };
  return (
    <Dialog
      open
      size="sm"
      onClose={confirm.isPending ? () => {} : onClose}
      title={t(paid ? "returns.refund.confirmTitle" : "returns.refund.failTitle")}
      description={t(paid ? "returns.refund.confirmText" : "returns.refund.failText", { amount, method: t(`payments.method.${method}`), name: record.customer.name })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={confirm.isPending}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="refund-confirm-form" variant={paid ? "primary" : "danger"} loading={confirm.isPending}>
            {t(paid ? "returns.refund.confirmYes" : "returns.refund.failYes")}
          </Button>
        </>
      }
    >
      <form id="refund-confirm-form" noValidate onSubmit={submit} className="space-y-4">
        {rest && <ErrorBanner error={rest} />}
        {paid && REFERENCE_REQUIRED.includes(method) && (
          <TextField label={t("payments.fields.transactionId")} required hint={t(`payments.record.refHint.${method}`)} value={transactionId} onChange={(e) => setTransactionId(e.target.value)} error={fields.transactionId} autoComplete="off" />
        )}
        <TextField label={t("returns.form.note")} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} error={fields.note} />
      </form>
    </Dialog>
  );
}

/** Fail hua refund dobara: wahi ya doosra tareeka, ya khate mein jama */
export function RetryRefundDialog({ record, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const retry = useRetryRefund();
  const [value, setValue] = useState(emptySettlement);
  const { fields, rest } = formErrors(retry.error, t);
  return (
    <Dialog
      open
      size="sm"
      onClose={retry.isPending ? () => {} : onClose}
      title={t("returns.refund.retryTitle")}
      description={t("returns.refund.retryText", { amount: formatMoney(record.refundLeft, locale) })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={retry.isPending}>
            {t("common.cancel")}
          </Button>
          <Button
            loading={retry.isPending}
            onClick={() =>
              retry.mutate(
                { id: record.id, ...settlementBody(value) },
                {
                  onSuccess: () => {
                    notify.success(t("returns.refund.retried"));
                    onClose();
                  },
                }
              )
            }
          >
            {t("returns.refund.retryYes")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {rest && <ErrorBanner error={rest} />}
        <SettlementFields value={value} onChange={setValue} canUseKhata={record.canUseKhata} online={record.refunds.some((r) => r.method === "ONLINE")} accounts={record.accounts} fields={fields} />
      </div>
    </Dialog>
  );
}
