"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, Icon, QrCode, SegmentedControl, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { upiLink } from "@/lib/upi";
import { usePaySupplier } from "../hooks/useSupplierQueries";
import { BankRows, CopyRow } from "./PayToDetails";

const METHODS = ["upi", "bank", "cash", "cheque"];
const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const newRequestId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);

/** Supplier ko paisa: 1) UPI app / bank se bhejo, 2) yahan darj karo. App khud paisa nahi bhejta. */
export default function PaySupplierDialog({ supplier, onClose, onEdit }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const pay = usePaySupplier();
  const due = Math.max(0, supplier.balance.outstanding);
  const [requestId] = useState(newRequestId); // dobara submit = wahi payment
  const [form, setForm] = useState({
    amount: due > 0 ? String(due) : "",
    method: supplier.upiId ? "upi" : supplier.accountNumber ? "bank" : "cash",
    paymentDate: todayIst(),
    reference: "",
    note: "",
  });
  const { fields, rest } = formErrors(pay.error, t);
  const set = (field) => (e) => {
    const value = field === "amount" ? e.target.value.replace(/[^\d.]/g, "") : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    if (pay.error) pay.reset();
  };
  const amount = Number(form.amount) || 0;
  const extra = Math.round((amount - due) * 100) / 100;
  const money = (v) => formatMoney(v, locale);
  const link = supplier.upiId ? upiLink({ upiId: supplier.upiId, name: supplier.accountHolder || supplier.name, amount, note: supplier.shop?.name }) : null;
  const missing = (
    <div className="space-y-2 text-sm">
      <p>{t(form.method === "upi" ? "suppliers.pay.noUpi" : "suppliers.pay.noBank")}</p>
      <Button size="sm" variant="secondary" icon="edit" onClick={onEdit}>
        {t("suppliers.pay.addDetails")}
      </Button>
    </div>
  );

  const submit = (e) => {
    e.preventDefault();
    pay.mutate(
      { id: supplier.id, data: { ...form, requestId } },
      {
        onSuccess: () => {
          notify.success(t("suppliers.pay.saved", { amount: money(amount) }));
          onClose();
        },
      },
    );
  };

  return (
    <Dialog
      open
      onClose={pay.isPending ? () => {} : onClose}
      title={t("suppliers.pay.title", { name: supplier.name })}
      description={due > 0 ? t("suppliers.pay.due", { amount: money(due) }) : t("suppliers.detail.settled")}
      footer={
        <Button type="submit" form="pay-supplier-form" icon="badgeCheck" loading={pay.isPending} disabled={amount <= 0} className="w-full">
          {amount > 0 ? t("suppliers.pay.confirm", { amount: money(amount) }) : t("suppliers.pay.enterAmount")}
        </Button>
      }
    >
      <form id="pay-supplier-form" noValidate onSubmit={submit} className="space-y-4">
        <ErrorBanner error={rest} />
        <TextField label={t("suppliers.pay.amount")} required inputMode="decimal" autoComplete="off" value={form.amount} onChange={set("amount")} error={fields.amount} hint={extra > 0 ? t("suppliers.pay.extra", { amount: money(extra) }) : undefined} className="font-mono" />
        <SegmentedControl label={t("suppliers.pay.method")} value={form.method} onChange={(method) => setForm((f) => ({ ...f, method }))} options={METHODS.map((m) => ({ value: m, label: t(`suppliers.pay.methods.${m}`) }))} />

        {form.method === "upi" && (
          <div className="rounded-card border border-border p-3">
            {link ? (
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                <QrCode text={link} label={t("suppliers.pay.qr", { name: supplier.name })} className="h-40 w-40 shrink-0" />
                <div className="w-full min-w-0 space-y-2">
                  <p className="text-sm">{t("suppliers.pay.upiHint")}</p>
                  <dl>
                    <CopyRow label={t("suppliers.form.upiId")} value={supplier.upiId} />
                  </dl>
                  <a href={link} className="flex min-h-10 items-center justify-center gap-2 rounded-theme border border-primary px-3 text-sm font-semibold text-primary sm:hidden">
                    <Icon name="smartphone" size={16} />
                    {t("suppliers.pay.openApp")}
                  </a>
                </div>
              </div>
            ) : (
              missing
            )}
          </div>
        )}
        {form.method === "bank" && (
          <div className="rounded-card border border-border p-3">
            {supplier.accountNumber ? (
              <>
                <p className="text-sm">{t("suppliers.pay.bankHint")}</p>
                <BankRows supplier={supplier} />
              </>
            ) : (
              missing
            )}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t("suppliers.pay.date")} type="date" max={todayIst()} value={form.paymentDate} onChange={set("paymentDate")} error={fields.paymentDate} />
          {form.method !== "cash" && <TextField label={t(`suppliers.pay.reference.${form.method}`)} maxLength={100} autoComplete="off" value={form.reference} onChange={set("reference")} error={fields.reference} className="font-mono" />}
        </div>
        <TextField label={t("suppliers.pay.note")} maxLength={300} value={form.note} onChange={set("note")} error={fields.note} />
        <p className="flex items-start gap-2 rounded-theme bg-accent/20 px-3 py-2 text-xs">
          <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
          {t("suppliers.pay.warning")}
        </p>
      </form>
    </Dialog>
  );
}
