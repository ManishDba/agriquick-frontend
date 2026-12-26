"use client";

import { useState } from "react";
import { Badge, Button, ConfirmDialog, Dialog, EmptyState, ErrorBanner, Icon, PageHeader, SegmentedControl, SelectField, SkeletonRows, TextField, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formErrors, formatDate, formatMoney } from "@/lib/format";
import { usePaymentAccounts, usePayments, useRemoveAccount, useSaveAccount } from "../hooks/usePaymentQueries";

// Paisa lene ke khate (UPI / bank / cash counter) + har khate ka hisaab (aaya, wapas, net) + khate ka itihaas.
// Shop admin: apni shop; Super Admin: shop chun kar. Badalna payment.manage se.
const TYPE_ICON = { UPI: "smartphone", BANK: "wallet", CASH: "store" };
const iso = (d) => d.toISOString().slice(0, 10);
const RANGES = {
  month: () => ({ from: iso(new Date(new Date().getFullYear(), new Date().getMonth(), 1)), to: iso(new Date()) }),
  days30: () => ({ from: iso(new Date(Date.now() - 29 * 86_400_000)), to: iso(new Date()) }),
  all: () => ({ from: "", to: "" }),
};

export default function PaymentAccountsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const isPlatform = user?.role?.scope === "platform";
  const [shopId, setShopId] = useState(isPlatform ? "" : String(user?.shopId || ""));
  const [range, setRange] = useState("month");
  const [selected, setSelected] = useState(null); // account id ya "ONLINE" / "UDHAAR"
  const [editing, setEditing] = useState(null); // {} naya | account
  const [removing, setRemoving] = useState(null);
  const notify = useNotify();
  const remove = useRemoveAccount();
  const dates = RANGES[range]();
  const query = usePaymentAccounts({ shopId, ...dates }, { enabled: Boolean(shopId) });
  const data = query.data;
  const money = (v) => formatMoney(v, undefined);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("payments.accounts.title")}
        description={t("payments.accounts.description")}
        actions={
          data?.canManage && (
            <Button icon="plus" onClick={() => setEditing({})}>
              {t("payments.accounts.add")}
            </Button>
          )
        }
      />
      <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-3 shadow-card sm:flex-row sm:items-center">
        {isPlatform && (
          <div className="sm:w-64">
            <ShopFilterSelect value={shopId} onChange={(v) => setShopId(v)} />
          </div>
        )}
        <SegmentedControl label={t("payments.accounts.period")} value={range} onChange={setRange} options={Object.keys(RANGES).map((k) => ({ value: k, label: t(`payments.accounts.range.${k}`) }))} />
      </div>

      {!shopId ? (
        <EmptyState icon="store" title={t("payments.accounts.pickShop")} />
      ) : query.isPending ? (
        <SkeletonRows rows={5} />
      ) : query.error ? (
        <ErrorBanner error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <>
          {data.accounts.length === 0 && <EmptyState icon="wallet" title={t("payments.accounts.emptyTitle")} message={t("payments.accounts.emptyMessage")} />}
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.accounts.map((a) => (
              <li key={a.id}>
                <AccountCard
                  account={a}
                  active={selected === a.id}
                  onSelect={() => setSelected(selected === a.id ? null : a.id)}
                  canManage={data.canManage}
                  onEdit={() => setEditing(a)}
                  onRemove={() => setRemoving(a)}
                  money={money}
                />
              </li>
            ))}
            {data.others.map((o) => (
              <li key={o.key}>
                <div className="flex h-full flex-col gap-3 rounded-card border border-dashed border-border bg-surface p-4">
                  <p className="flex items-center gap-2 font-semibold">
                    <Icon name={o.key === "ONLINE" ? "globe" : o.key === "UDHAAR" ? "book" : "alert"} size={18} className="text-muted" />
                    {t(`payments.accounts.other.${o.key}`)}
                  </p>
                  <Totals totals={o.totals} money={money} />
                </div>
              </li>
            ))}
          </ul>
          {selected && <AccountHistory accountId={selected} account={data.accounts.find((a) => a.id === selected)} dates={dates} />}
        </>
      )}

      {editing && <AccountDialog account={editing} shopId={shopId} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(removing)}
        title={t("payments.accounts.removeTitle")}
        message={t("payments.accounts.removeMessage", { name: removing?.label || "" })}
        confirmLabel={t("payments.accounts.remove")}
        danger
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          const res = await remove.mutateAsync(removing.id);
          notify.success(res.removed ? t("payments.accounts.removed") : t("payments.accounts.deactivated"));
          if (selected === removing.id) setSelected(null);
        }}
      />
    </div>
  );
}

function Totals({ totals, money }) {
  const { t } = useI18n();
  return (
    <dl className="grid grid-cols-3 gap-2 text-center text-xs">
      <div>
        <dt className="text-muted">{t("payments.accounts.received")}</dt>
        <dd className="font-mono text-sm font-semibold tabular-nums">{money(totals.received)}</dd>
      </div>
      <div>
        <dt className="text-muted">{t("payments.accounts.refunded")}</dt>
        <dd className="font-mono text-sm tabular-nums text-danger">{money(totals.refunded)}</dd>
      </div>
      <div>
        <dt className="text-muted">{t("payments.accounts.net")}</dt>
        <dd className="font-mono text-sm font-bold tabular-nums text-primary">{money(totals.net)}</dd>
      </div>
    </dl>
  );
}

function AccountCard({ account: a, active, onSelect, canManage, onEdit, onRemove, money }) {
  const { t } = useI18n();
  const detail = a.type === "UPI" ? a.upiId : a.type === "BANK" ? [a.bankName, a.accountNumberMasked, a.ifsc].filter(Boolean).join(" · ") : t("payments.accounts.cashHint");
  return (
    <div
      className={`flex h-full flex-col gap-3 rounded-card border bg-surface p-4 shadow-card transition-colors ${active ? "border-primary ring-2 ring-primary/20" : "border-border"} ${a.status !== "active" ? "opacity-60" : ""}`}
    >
      <button type="button" onClick={onSelect} aria-expanded={active} className="flex items-start gap-3 text-left">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary">
          <Icon name={TYPE_ICON[a.type]} size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5 font-semibold">
            {a.label}
            {a.isDefault && <Badge tone="success">{t("payments.accounts.default")}</Badge>}
            {a.status !== "active" && <Badge>{t("payments.accounts.inactive")}</Badge>}
          </span>
          <span className="block text-xs text-muted">
            {t(`payments.accounts.type.${a.type}`)} · {detail}
          </span>
          <span className="block text-xs text-muted">{t("payments.accounts.count", { count: a.totals.count })}</span>
        </span>
      </button>
      <Totals totals={a.totals} money={money} />
      {canManage && (
        <div className="mt-auto flex gap-2 border-t border-border pt-3">
          <Button size="sm" variant="secondary" icon="edit" onClick={onEdit}>
            {t("payments.accounts.edit")}
          </Button>
          {a.status === "active" && (
            <Button size="sm" variant="dangerOutline" icon="trash" onClick={onRemove}>
              {t("payments.accounts.remove")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** Ek khate ke bhugtan (tareekh ke hisaab se) */
function AccountHistory({ accountId, account, dates }) {
  const { t, locale } = useI18n();
  const list = usePayments({ accountId, ...dates, page: 1, limit: 50 });
  const rows = list.data?.payments || [];
  return (
    <section aria-label={t("payments.accounts.history")} className="rounded-card border border-border bg-surface shadow-card">
      <h2 className="border-b border-border p-4 font-heading text-lg font-semibold sm:text-base">{t("payments.accounts.historyFor", { name: account?.label || "" })}</h2>
      {list.isPending ? (
        <SkeletonRows rows={4} />
      ) : rows.length === 0 ? (
        <p className="p-4 text-sm text-muted">{t("payments.accounts.historyEmpty")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
              <span className="min-w-0">
                <span className="font-mono text-xs font-semibold">{p.number}</span> <span className="text-muted">{t(`payments.method.${p.method}`)}</span>
                <span className="block text-xs text-muted">
                  {formatDate(p.paymentDate, locale)} · {p.order?.orderNumber || ""} {p.customer?.name ? `· ${p.customer.name}` : ""} {p.transactionId ? `· ${p.transactionId}` : ""}
                </span>
              </span>
              <span className={`font-mono font-semibold tabular-nums ${p.type === "refund" ? "text-danger" : ""}`}>
                {p.type === "refund" ? "− " : ""}
                {formatMoney(p.amount, locale)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const EMPTY = { type: "UPI", label: "", upiId: "", holderName: "", bankName: "", accountNumber: "", ifsc: "", isDefault: false };

function AccountDialog({ account, shopId, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const save = useSaveAccount();
  const isEdit = Boolean(account.id);
  const [form, setForm] = useState(() => ({ ...EMPTY, ...Object.fromEntries(Object.entries(account).map(([k, v]) => [k, v ?? ""])), accountNumber: isEdit ? "" : "" }));
  const { fields, rest } = formErrors(save.error, t);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const body = { label: form.label, holderName: form.holderName, isDefault: form.isDefault };
    if (form.type === "UPI") body.upiId = form.upiId;
    if (form.type === "BANK") Object.assign(body, { bankName: form.bankName, ifsc: form.ifsc, ...(form.accountNumber ? { accountNumber: form.accountNumber } : {}) });
    save.mutate(isEdit ? { id: account.id, ...body } : { shopId, type: form.type, ...body }, {
      onSuccess: () => {
        notify.success(t("payments.accounts.saved"));
        onClose();
      },
    });
  };
  return (
    <Dialog open onClose={onClose} title={isEdit ? t("payments.accounts.editTitle") : t("payments.accounts.addTitle")}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <ErrorBanner error={rest} />
        {!isEdit && (
          <SelectField
            label={t("payments.accounts.typeLabel")}
            value={form.type}
            onChange={set("type")}
            options={["UPI", "BANK", "CASH"].map((v) => ({ value: v, label: t(`payments.accounts.type.${v}`) }))}
          />
        )}
        <TextField
          label={t("payments.accounts.label")}
          required
          value={form.label}
          onChange={set("label")}
          maxLength={80}
          placeholder={t(`payments.accounts.labelPlaceholder.${form.type}`)}
          error={fields.label}
        />
        {form.type === "UPI" && <TextField rule="upi" label={t("payments.accounts.upiId")} required value={form.upiId} onChange={set("upiId")} placeholder="shopname@okaxis" error={fields.upiId} />}
        {form.type === "BANK" && (
          <>
            <TextField label={t("payments.accounts.bankName")} value={form.bankName} onChange={set("bankName")} error={fields.bankName} />
            <TextField
              rule="account" label={t("payments.accounts.accountNumber")}
              required={!isEdit}
              inputMode="numeric"
              value={form.accountNumber}
              onChange={set("accountNumber")}
              placeholder={isEdit ? account.accountNumberMasked || "" : ""}
              hint={isEdit ? t("payments.accounts.accountKeep") : undefined}
              error={fields.accountNumber}
            />
            <TextField rule="ifsc" label={t("payments.accounts.ifsc")} required value={form.ifsc} onChange={set("ifsc")} placeholder="SBIN0001234" error={fields.ifsc} />
          </>
        )}
        {form.type !== "CASH" && <TextField label={t("payments.accounts.holderName")} value={form.holderName} onChange={set("holderName")} error={fields.holderName} />}
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={Boolean(form.isDefault)} onChange={set("isDefault")} className="h-4 w-4 accent-[var(--aq-primary)]" />
          {t("payments.accounts.makeDefault")}
        </label>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={save.isPending}>
            {t("payments.accounts.save")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
