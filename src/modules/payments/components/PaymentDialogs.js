"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, Icon, SelectField, TextAreaField, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { useRecordPayment, useRefundPayment } from "../hooks/usePaymentQueries";
import { MANUAL_METHODS, REFERENCE_REQUIRED } from "../config/paymentOptions";

const newRequestId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);
const todayIso = () => new Date().toISOString().slice(0, 10);

/** Form wala dialog: footer ka submit button form se juda */
function FormDialog({ open, onClose, title, description, busy, confirmLabel, danger = false, onSubmit, children }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="payment-dialog-form" variant={danger ? "danger" : "primary"} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form
        id="payment-dialog-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="space-y-4"
      >
        {children}
      </form>
    </Dialog>
  );
}

/** Shop: payment darj (cash, UPI, card, bank, udhaar). Rakam pehle se baaki jitni; aadha bhi chalega. */
/** methods: shop ke chalu counter tareeke (Super Admin > shop > Payment methods); na ho to sab */
const METHOD_ACCOUNT_TYPE = { UPI: "UPI", CARD: "BANK", BANK_TRANSFER: "BANK", CASH: "CASH" };
export function RecordPaymentDialog({ order, methods, accounts = [], onClose }) {
  const allowed = MANUAL_METHODS.filter((m) => !methods || methods.includes(m));
  const { t, locale } = useI18n();
  const notify = useNotify();
  const record = useRecordPayment();
  const [requestId] = useState(newRequestId); // dobara submit = wahi record
  const [form, setForm] = useState({ method: allowed[0] || "CASH", accountId: "", amount: String(order.amountDue), transactionId: "", paymentDate: todayIso(), note: "" });
  const { fields, rest } = formErrors(record.error, t);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const needsRef = REFERENCE_REQUIRED.includes(form.method);

  return (
    <FormDialog
      open
      onClose={onClose}
      title={t("payments.record.title", { number: order.orderNumber })}
      description={t("payments.record.due", { amount: formatMoney(order.amountDue, locale) })}
      busy={record.isPending}
      confirmLabel={t("payments.record.save")}
      onSubmit={() =>
        record.mutate(
          { orderId: order.id, requestId, ...form, accountId: form.accountId ? Number(form.accountId) : undefined, transactionId: form.transactionId.trim() || undefined },
          {
            onSuccess: () => {
              notify.success(t("payments.record.saved"));
              onClose();
            },
          },
        )
      }
    >
      <ErrorBanner error={rest} />
      <SelectField
        label={t("payments.fields.method")}
        value={form.method}
        onChange={set("method")}
        error={fields.method}
        options={allowed.map((m) => ({ value: m, label: t(`payments.method.${m}`) }))}
      />
      {form.method === "UDHAAR" && <p className="rounded-theme bg-surface-tint px-3 py-2 text-xs">{t("payments.record.udhaarNote")}</p>}
      {/* Kis khate mein aaya (UPI ID / bank / counter) - khaali = us type ka default */}
      {accounts.some((a) => a.type === METHOD_ACCOUNT_TYPE[form.method]) && (
        <SelectField
          label={t("payments.fields.account")}
          value={form.accountId}
          onChange={set("accountId")}
          error={fields.accountId}
          options={[
            { value: "", label: t("payments.record.defaultAccount") },
            ...accounts.filter((a) => a.type === METHOD_ACCOUNT_TYPE[form.method]).map((a) => ({ value: String(a.id), label: [a.label, a.upiId || a.accountNumber].filter(Boolean).join(" · ") })),
          ]}
        />
      )}
      <TextField label={t("payments.fields.amount")} inputMode="decimal" required value={form.amount} onChange={set("amount")} error={fields.amount} hint={t("payments.record.partialHint")} />
      <TextField
        label={t("payments.fields.transactionId")}
        required={needsRef}
        value={form.transactionId}
        onChange={set("transactionId")}
        maxLength={100}
        autoComplete="off"
        error={fields.transactionId}
        hint={t(needsRef ? `payments.record.refHint.${form.method}` : "payments.record.refOptional")}
      />
      <TextField label={t("payments.fields.date")} type="date" max={todayIso()} value={form.paymentDate} onChange={set("paymentDate")} error={fields.paymentDate} />
      <TextAreaField label={t("payments.fields.note")} value={form.note} onChange={set("note")} maxLength={500} error={fields.note} />
    </FormDialog>
  );
}

/** Shop: refund (poora ya kuch). Online -> gateway se wapas; baaki -> shop ne haath se diya. */
export function RefundDialog({ payment, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const refund = useRefundPayment();
  const [requestId] = useState(newRequestId);
  const [amount, setAmount] = useState(String(payment.refundable));
  const [reason, setReason] = useState("");
  const { fields, rest } = formErrors(refund.error, t);

  return (
    <FormDialog
      open
      onClose={onClose}
      title={t("payments.refund.title", { number: payment.number })}
      description={t(payment.method === "ONLINE" ? "payments.refund.online" : "payments.refund.manual", { amount: formatMoney(payment.refundable, locale) })}
      busy={refund.isPending}
      confirmLabel={t("payments.refund.confirm")}
      danger
      onSubmit={() =>
        refund.mutate(
          { id: payment.id, amount, reason, requestId },
          {
            onSuccess: (data) => {
              notify.success(t(data.payment.status === "PENDING" ? "payments.refund.pending" : "payments.refund.done"));
              onClose();
            },
          },
        )
      }
    >
      <ErrorBanner error={rest} />
      <TextField label={t("payments.fields.amount")} inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} error={fields.amount} />
      <TextAreaField label={t("payments.fields.reason")} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} error={fields.reason} />
    </FormDialog>
  );
}

/** SIRF development (mock gateway): asli gateway ke page ki jagah. Asli paisa nahi. */
export function MockGatewayDialog({ amount, busy, onResult, onClose }) {
  const { t, locale } = useI18n();
  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      title={t("payments.mock.title")}
      description={t("payments.mock.description")}
      size="sm"
      footer={
        <>
          <Button variant="dangerOutline" icon="ban" disabled={busy} onClick={() => onResult("failure")}>
            {t("payments.mock.fail")}
          </Button>
          <Button icon="badgeCheck" loading={busy} onClick={() => onResult("success")}>
            {t("payments.mock.pay", { amount: formatMoney(amount, locale) })}
          </Button>
        </>
      }
    >
      <p className="flex items-start gap-2 rounded-theme bg-accent/25 px-3 py-2 text-sm">
        <Icon name="alert" className="mt-0.5" />
        {t("payments.mock.warning")}
      </p>
    </Dialog>
  );
}
