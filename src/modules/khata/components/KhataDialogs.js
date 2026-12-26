"use client";

import { useEffect, useState } from "react";
import { Button, Dialog, ErrorBanner, SearchSelect, SegmentedControl, SelectField, TextAreaField, TextField, useNotify } from "@/components/ui";
import { ShopFilterSelect } from "@/modules/shops";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { useAddKhataEntry, useKhataCustomers, useReverseKhataEntry, useSaveKhataAccount } from "../hooks/useKhataQueries";
import { KHATA_PAYMENT_METHODS, REFERENCE_REQUIRED } from "../config/khataOptions";

const newRequestId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
const todayIso = () => new Date().toISOString().slice(0, 10);
const addDaysIso = (iso, days) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Number(days || 0));
  return d.toISOString().slice(0, 10);
};

function FormDialog({ title, description, busy, confirmLabel, danger = false, onSubmit, onClose, size = "sm", children }) {
  const { t } = useI18n();
  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      title={title}
      description={description}
      size={size}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="khata-dialog-form" variant={danger ? "danger" : "primary"} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form
        id="khata-dialog-form"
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

/** Naya khata / badlo. Naye mein purana baaki (+ udhar, - advance). */
export function AccountFormDialog({ account, onClose, onSaved }) {
  const { t } = useI18n();
  const { user: me } = useAuth();
  const notify = useNotify();
  const save = useSaveKhataAccount();
  const editing = Boolean(account);
  const [form, setForm] = useState({
    name: account?.name || "",
    phone: account?.phone || "",
    village: account?.village || "",
    address: account?.address || "",
    creditDays: String(account?.creditDays ?? 30),
    note: account?.note || "",
    openingBalance: "",
    openingDate: todayIso(),
    shopId: "",
  });
  const { fields, rest } = formErrors(save.error, t, { SHOP_REQUIRED: "shopId", SHOP_NOT_FOUND: "shopId" });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const isPlatform = me.role.scope === "platform";

  // App customer chunna (sirf naya khata): khoj 300ms ruk kar
  const [customer, setCustomer] = useState(null);
  const [customerQuery, setCustomerQuery] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setSearch(customerQuery.trim()), 300);
    return () => clearTimeout(id);
  }, [customerQuery]);
  const canSearch = !editing && (!isPlatform || Boolean(form.shopId));
  const customers = useKhataCustomers({ search, shopId: isPlatform ? form.shopId : "" }, { enabled: canSearch });
  const customerOptions = (customers.data || []).map((c) => ({
    value: c.id,
    label: c.name,
    description: [c.phone, c.village, c.email].filter(Boolean).join(" · "),
    disabled: Boolean(c.accountId),
    badge: c.accountId ? t("khata.form.hasKhata") : null,
    customer: c,
  }));
  const pickCustomer = (option) => {
    const c = option.customer;
    setCustomer(option);
    setForm((f) => ({ ...f, name: c.name || "", phone: c.phone || "", village: c.village || "", address: c.address || "" }));
  };
  const clearCustomer = () => {
    setCustomer(null);
    setForm((f) => ({ ...f, name: "", phone: "", village: "", address: "" }));
  };

  const submit = () => {
    const { openingBalance, openingDate, shopId, ...base } = form;
    const data = editing ? base : { ...base, openingBalance, openingDate, customerId: customer?.value, ...(isPlatform ? { shopId } : {}) };
    save.mutate(
      { id: account?.id, data },
      {
        onSuccess: (res) => {
          notify.success(t(editing ? "khata.form.updated" : "khata.form.created"));
          onSaved?.(res.account);
          onClose();
        },
      }
    );
  };

  return (
    <FormDialog title={t(editing ? "khata.form.editTitle" : "khata.form.createTitle")} busy={save.isPending} confirmLabel={t("khata.form.save")} onSubmit={submit} onClose={onClose} size="md">
      <ErrorBanner error={rest} />
      {!editing && isPlatform && (
        <div className="space-y-1">
          <ShopFilterSelect
            value={form.shopId}
            onChange={(v) => {
              setForm((f) => ({ ...f, shopId: v }));
              setCustomer(null); // customer us shop ka hona chahiye
            }}
          />
          {fields.shopId && <p className="text-xs text-danger">{fields.shopId}</p>}
        </div>
      )}
      {!editing && (
        <SearchSelect
          label={t("khata.fields.customer")}
          hint={t(canSearch ? "khata.form.customerHint" : "khata.form.pickShopFirst")}
          error={fields.customerId}
          disabled={!canSearch}
          query={customerQuery}
          onQueryChange={setCustomerQuery}
          options={customerOptions}
          loading={customers.isFetching}
          selected={customer}
          onSelect={pickCustomer}
          onClear={clearCustomer}
          placeholder={t("khata.form.customerPlaceholder")}
          emptyText={t(search ? "khata.form.noCustomerMatch" : "khata.form.noCustomers")}
          footer={t("khata.form.notInList")}
        />
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label={t("khata.fields.name")} required maxLength={150} value={form.name} onChange={set("name")} error={fields.name} />
        <TextField rule="phone" label={t("khata.fields.phone")} type="tel" inputMode="tel" maxLength={20} value={form.phone} onChange={set("phone")} error={fields.phone} hint={t("khata.form.phoneHint")} />
        <TextField label={t("khata.fields.village")} maxLength={100} value={form.village} onChange={set("village")} error={fields.village} />
        <TextField label={t("khata.fields.creditDays")} inputMode="numeric" value={form.creditDays} onChange={set("creditDays")} error={fields.creditDays} hint={t("khata.form.creditDaysHint")} />
        <div className="sm:col-span-2">
          <TextField label={t("khata.fields.address")} maxLength={255} value={form.address} onChange={set("address")} error={fields.address} />
        </div>
        {!editing && (
          <>
            <TextField label={t("khata.fields.openingBalance")} inputMode="decimal" value={form.openingBalance} onChange={set("openingBalance")} error={fields.openingBalance} hint={t("khata.form.openingHint")} />
            <TextField label={t("khata.fields.openingDate")} type="date" max={todayIso()} value={form.openingDate} onChange={set("openingDate")} error={fields.openingDate} />
          </>
        )}
        <div className="sm:col-span-2">
          <TextAreaField label={t("khata.fields.note")} maxLength={500} value={form.note} onChange={set("note")} error={fields.note} />
        </div>
      </div>
    </FormDialog>
  );
}

/** Udhar do / payment lo / adjustment. requestId: dobara submit = wahi entry. */
export function EntryDialog({ account, kind, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const add = useAddKhataEntry();
  const [requestId] = useState(newRequestId);
  const balance = account.balance;
  const [form, setForm] = useState({
    amount: kind === "payment" && balance.outstanding > 0 ? String(balance.outstanding) : "",
    entryDate: todayIso(),
    dueDate: "",
    method: "CASH",
    transactionId: "",
    direction: "credit",
    description: "",
    note: "",
  });
  const { fields, rest } = formErrors(add.error, t);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const isDebit = kind === "udhar" || (kind === "adjustment" && form.direction === "debit");
  const needsRef = kind === "payment" && REFERENCE_REQUIRED.includes(form.method);
  const amount = Number(form.amount) || 0;
  const after = balance.balance + (isDebit ? amount : -amount);

  return (
    <FormDialog
      title={t(`khata.entry.${kind}.title`, { name: account.name })}
      description={t("khata.entry.current", { amount: formatMoney(balance.balance, locale) })}
      busy={add.isPending}
      confirmLabel={t(`khata.entry.${kind}.save`)}
      onClose={onClose}
      onSubmit={() =>
        add.mutate(
          {
            accountId: account.id,
            data: {
              requestId,
              kind,
              amount: form.amount,
              entryDate: form.entryDate,
              ...(isDebit && form.dueDate ? { dueDate: form.dueDate } : {}),
              ...(kind === "payment" ? { method: form.method, transactionId: form.transactionId.trim() || undefined } : {}),
              ...(kind === "adjustment" ? { direction: form.direction } : {}),
              description: form.description,
              note: form.note,
            },
          },
          {
            onSuccess: () => {
              notify.success(t(`khata.entry.${kind}.saved`));
              onClose();
            },
          }
        )
      }
    >
      <ErrorBanner error={rest} />
      {kind === "adjustment" && (
        <SegmentedControl
          label={t("khata.fields.direction")}
          value={form.direction}
          onChange={(v) => setForm((f) => ({ ...f, direction: v }))}
          options={[
            { value: "credit", label: t("khata.entry.adjustment.credit") },
            { value: "debit", label: t("khata.entry.adjustment.debit") },
          ]}
        />
      )}
      <TextField label={t("khata.fields.amount")} required inputMode="decimal" value={form.amount} onChange={set("amount")} error={fields.amount} />
      {kind === "payment" && (
        <>
          <SelectField label={t("khata.fields.method")} value={form.method} onChange={set("method")} error={fields.method} options={KHATA_PAYMENT_METHODS.map((m) => ({ value: m, label: t(`khata.method.${m}`) }))} />
          <TextField
            label={t("payments.fields.transactionId")}
            required={needsRef}
            autoComplete="off"
            maxLength={100}
            value={form.transactionId}
            onChange={set("transactionId")}
            error={fields.transactionId}
            hint={t(needsRef ? `payments.record.refHint.${form.method}` : "payments.record.refOptional")}
          />
        </>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label={t("khata.fields.date")} type="date" max={todayIso()} value={form.entryDate} onChange={set("entryDate")} error={fields.entryDate} />
        {isDebit && (
          <TextField
            label={t("khata.fields.dueDate")}
            type="date"
            min={form.entryDate}
            value={form.dueDate}
            onChange={set("dueDate")}
            error={fields.dueDate}
            hint={t("khata.entry.dueHint", { date: addDaysIso(form.entryDate, account.creditDays) })}
          />
        )}
      </div>
      <TextField
        label={t(kind === "adjustment" ? "khata.fields.reason" : "khata.fields.description")}
        required={kind !== "payment"}
        maxLength={200}
        value={form.description}
        onChange={set("description")}
        error={fields.description}
        hint={kind === "udhar" ? t("khata.entry.udhar.descHint") : null}
      />
      <TextAreaField label={t("khata.fields.note")} maxLength={500} value={form.note} onChange={set("note")} error={fields.note} />
      {amount > 0 && (
        <p className="rounded-theme bg-surface-muted px-3 py-2 text-sm">
          {t("khata.entry.after")}{" "}
          <span className="font-mono font-semibold">{after >= 0 ? formatMoney(after, locale) : t("khata.balance.advanceOf", { amount: formatMoney(-after, locale) })}</span>
        </p>
      )}
    </FormDialog>
  );
}

/** Galat entry ki ulti entry (asli entry rehti hai) */
export function ReverseDialog({ entry, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const reverse = useReverseKhataEntry();
  const [reason, setReason] = useState("");
  const { fields, rest } = formErrors(reverse.error, t);
  return (
    <FormDialog
      title={t("khata.reverse.title")}
      description={t("khata.reverse.description", { description: entry.description, amount: formatMoney(entry.amount, locale) })}
      busy={reverse.isPending}
      confirmLabel={t("khata.reverse.confirm")}
      danger
      onClose={onClose}
      onSubmit={() =>
        reverse.mutate(
          { entryId: entry.id, reason },
          {
            onSuccess: () => {
              notify.success(t("khata.reverse.done"));
              onClose();
            },
          }
        )
      }
    >
      <ErrorBanner error={rest} />
      <TextAreaField label={t("khata.fields.reason")} required maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} error={fields.reason} />
    </FormDialog>
  );
}
