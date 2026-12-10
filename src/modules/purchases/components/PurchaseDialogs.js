"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, SelectField, TextAreaField, TextField, controlClass, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney, formatQty } from "@/lib/format";
import { useCancelPurchase, useReceivePurchase, useRecordPayment } from "../hooks/usePurchaseQueries";
import { PAYMENT_METHODS } from "../config/purchaseOptions";

const todayIso = () => new Date().toISOString().slice(0, 10);

/** Maal aaya: har pending line ka "abhi aaya". Stock sirf itna judta hai. */
export function ReceiveDialog({ po, open, onClose }) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onClose={onClose} size="lg" title={t("purchases.receiveForm.title")} description={t("purchases.receiveForm.description", { po: po.poNumber })}>
      {open && <ReceiveForm po={po} onClose={onClose} />}
    </Dialog>
  );
}

function ReceiveForm({ po, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const receive = useReceivePurchase();
  const pendingLines = po.items.filter((i) => i.pendingQuantity > 0);
  const [qty, setQty] = useState(() => Object.fromEntries(pendingLines.map((i) => [i.id, String(i.pendingQuantity)])));
  const [form, setForm] = useState({ receivedDate: todayIso(), supplierInvoiceNo: po.supplierInvoiceNo || "", note: "" });
  const { fields, rest } = formErrors(receive.error, t);
  // Backend errors "items.<i>" = pendingLines ka kram (poori list bheji jaati hai)
  const lineError = (lineId) => fields[`items.${pendingLines.findIndex((l) => l.id === lineId)}.quantity`];

  const submit = (e) => {
    e.preventDefault();
    receive.mutate(
      { id: po.id, data: { ...form, items: pendingLines.map((l) => ({ itemId: l.id, quantity: qty[l.id] || "0" })) } },
      {
        onSuccess: () => {
          notify.success(t("purchases.receiveForm.saved"));
          onClose();
        },
      }
    );
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <ErrorBanner error={rest} />
      {fields.items && <p className="text-xs text-danger">{fields.items}</p>}
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setQty(Object.fromEntries(pendingLines.map((i) => [i.id, String(i.pendingQuantity)])))}>
          {t("purchases.receiveForm.fillAll")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setQty(Object.fromEntries(pendingLines.map((i) => [i.id, ""])))}>
          {t("purchases.receiveForm.clear")}
        </Button>
      </div>
      <ul className="divide-y divide-border rounded-theme border border-border">
        {pendingLines.map((l) => {
          const error = lineError(l.id);
          return (
            <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto_120px] items-center gap-3 px-3 py-2">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {l.product.name} · {l.variant.name}
                </span>
                <span className="font-mono text-[11px] text-muted">{l.variant.sku}</span>
              </span>
              <span className="text-right text-xs text-muted">
                {t("purchases.receiveForm.colPending")}
                <span className="block font-mono text-sm text-text">{formatQty(l.pendingQuantity, locale)}</span>
              </span>
              <div>
                <input
                  aria-label={`${t("purchases.receiveForm.colNow")}: ${l.product.name}`}
                  aria-invalid={Boolean(error)}
                  inputMode="decimal"
                  value={qty[l.id]}
                  onChange={(e) => {
                    setQty((q) => ({ ...q, [l.id]: e.target.value.replace(/[^\d.,]/g, "") }));
                    if (receive.error) receive.reset();
                  }}
                  className={`${controlClass} ${error ? "border-danger" : "border-border"} text-right font-mono`}
                />
                {error && <p className="mt-1 text-[11px] text-danger">{error}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t("purchases.receiveForm.receivedDate")}
          type="date"
          max={todayIso()}
          value={form.receivedDate}
          onChange={(e) => setForm((f) => ({ ...f, receivedDate: e.target.value }))}
          error={fields.receivedDate}
        />
        <TextField
          label={t("purchases.receiveForm.invoiceNo")}
          maxLength={50}
          value={form.supplierInvoiceNo}
          onChange={(e) => setForm((f) => ({ ...f, supplierInvoiceNo: e.target.value }))}
          error={fields.supplierInvoiceNo}
          className="font-mono"
        />
        <div className="sm:col-span-2">
          <TextAreaField
            label={t("purchases.receiveForm.note")}
            rows={2}
            maxLength={500}
            placeholder={t("purchases.receiveForm.notePlaceholder")}
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            error={fields.note}
          />
        </div>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={receive.isPending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" icon="received" loading={receive.isPending}>
          {t("purchases.receiveForm.save")}
        </Button>
      </div>
    </form>
  );
}

/** Supplier ko payment (is PO ke against) */
export function PaymentDialog({ po, open, onClose }) {
  const { t, locale } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={t("purchases.paymentForm.title")}
      description={t("purchases.paymentForm.description", { po: po.poNumber, due: formatMoney(po.amountDue, locale) })}
    >
      {open && <PaymentForm po={po} onClose={onClose} />}
    </Dialog>
  );
}

function PaymentForm({ po, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const pay = useRecordPayment();
  const [form, setForm] = useState({ amount: "", paymentDate: todayIso(), method: "upi", reference: "", note: "" });
  const { fields, rest } = formErrors(pay.error, t);
  const set = (field) => (e) => {
    const value = field === "amount" ? e.target.value.replace(/[^\d.,]/g, "") : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    if (pay.error) pay.reset();
  };

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        pay.mutate(
          { id: po.id, data: form },
          {
            onSuccess: () => {
              notify.success(t("purchases.paymentForm.saved"));
              onClose();
            },
          }
        );
      }}
    >
      <ErrorBanner error={rest} />
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <TextField label={t("purchases.paymentForm.amount")} required autoFocus inputMode="decimal" value={form.amount} onChange={set("amount")} error={fields.amount} className="font-mono" />
        </div>
        <Button variant="secondary" onClick={() => setForm((f) => ({ ...f, amount: String(po.amountDue) }))}>
          {t("purchases.paymentForm.payFull")}
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("purchases.paymentForm.date")} type="date" max={todayIso()} value={form.paymentDate} onChange={set("paymentDate")} error={fields.paymentDate} />
        <SelectField
          label={t("purchases.paymentForm.method")}
          value={form.method}
          onChange={set("method")}
          options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`purchases.methods.${m}`) }))}
          error={fields.method}
        />
      </div>
      <TextField
        label={t("purchases.paymentForm.reference")}
        maxLength={100}
        placeholder={t("purchases.paymentForm.referencePlaceholder")}
        value={form.reference}
        onChange={set("reference")}
        error={fields.reference}
        className="font-mono"
      />
      <TextField label={t("purchases.paymentForm.note")} maxLength={500} value={form.note} onChange={set("note")} error={fields.note} />
      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={pay.isPending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" icon="wallet" loading={pay.isPending}>
          {t("purchases.paymentForm.save")}
        </Button>
      </div>
    </form>
  );
}

/** Cancel (wajah ke saath) */
export function CancelDialog({ po, open, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const cancel = useCancelPurchase();
  const [reason, setReason] = useState("");
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={t("purchases.detail.cancelTitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={cancel.isPending}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="danger"
            icon="ban"
            loading={cancel.isPending}
            onClick={() =>
              cancel.mutate(
                { id: po.id, data: { reason } },
                {
                  onSuccess: () => {
                    notify.success(t("purchases.detail.cancelled"));
                    onClose();
                  },
                }
              )
            }
          >
            {t("purchases.detail.cancel")}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm">{t("purchases.detail.cancelMessage", { po: po.poNumber })}</p>
        <ErrorBanner error={cancel.error} />
        <TextField label={t("purchases.detail.cancelReason")} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
    </Dialog>
  );
}
