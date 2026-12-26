"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, ConfirmDialog, Dialog, ErrorBanner, Icon, PageHeader, SkeletonRows, TextField, useNotify } from "@/components/ui";
import { LogoutButton, useAuth } from "@/modules/auth";
import { NOTIFICATION_SETTINGS_HIDDEN_ROLES } from "@/modules/notifications";
import { LanguageToggle, useI18n } from "@/i18n";
import { isFeatureEnabled } from "@/config/features";
import { formErrors } from "@/lib/format";
import AddressFields, { EMPTY_ADDRESS, toAddressForm } from "@/modules/orders/components/AddressFields";
import { useAddresses, useDeleteAddress, useSaveAddress } from "@/modules/orders/hooks/useOrderQueries";

// Mera profile (har role): naam, mobile, bhasha. Customer: saved pate (checkout par chunne ke liye) + jaldi ke links.
export default function ProfilePage() {
  const { t } = useI18n();
  const { user, can, saveLanguage, hasRole } = useAuth();
  const isCustomer = user.role.scope === "self";
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t("account.title")} description={t("account.description")} />
      <ProfileForm key={`${user.name}-${user.phone}`} />
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 shadow-card">
        <span>
          <span className="block font-semibold">{t("common.language")}</span>
          <span className="text-sm text-muted">{t("settings.languageHint")}</span>
        </span>
        <LanguageToggle onChange={saveLanguage} />
      </section>
      {isCustomer && can("order.create") && isFeatureEnabled("orders") && <AddressBook />}
      <section className="grid gap-3 sm:grid-cols-3">
        {[
          { href: "/dashboard/notifications/settings", icon: "bell", key: "notifications", show: isFeatureEnabled("notifications") && !hasRole(...NOTIFICATION_SETTINGS_HIDDEN_ROLES) },
          { href: "/dashboard/reviews/mine", icon: "star", key: "reviews", show: isCustomer && isFeatureEnabled("reviews") },
          { href: "/dashboard/complaints", icon: "alert", key: "help", show: isCustomer && isFeatureEnabled("complaints") },
        ]
          .filter((l) => l.show)
          .map((l) => (
            <Link key={l.key} href={l.href} className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-card hover:border-primary">
              <Icon name={l.icon} size={20} className="text-primary" />
              <span className="font-semibold">{t(`account.links.${l.key}`)}</span>
            </Link>
          ))}
      </section>
      <LogoutButton className="w-full justify-center" />
    </div>
  );
}

function ProfileForm() {
  const { t } = useI18n();
  const { user, saveProfile } = useAuth();
  const notify = useNotify();
  const [v, setV] = useState({ name: user.name || "", phone: user.phone || "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { fields, rest } = formErrors(error, t);
  const dirty = v.name !== (user.name || "") || v.phone !== (user.phone || "");
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveProfile({ name: v.name.trim(), phone: v.phone.trim() });
      notify.success(t("account.saved"));
    } catch (err) {
      setError(err);
      if (!err.errors) notify.error(err);
    } finally {
      setSaving(false);
    }
  };
  return (
    <form onSubmit={submit} className="grid gap-4 rounded-card border border-border bg-surface p-4 shadow-card sm:grid-cols-2 sm:p-5" noValidate>
      {rest && (
        <div className="sm:col-span-2">
          <ErrorBanner error={rest} />
        </div>
      )}
      <TextField label={t("account.name")} required value={v.name} maxLength={150} error={fields.name} autoComplete="name" onChange={(e) => setV((x) => ({ ...x, name: e.target.value }))} />
      <TextField
        rule="phone" label={t("account.phone")}
        type="tel"
        inputMode="tel"
        value={v.phone}
        maxLength={20}
        error={fields.phone}
        autoComplete="tel"
        onChange={(e) => setV((x) => ({ ...x, phone: e.target.value }))}
      />
      <TextField label={t("account.email")} value={user.email || ""} disabled hint={t("account.emailHint")} />
      <div className="flex items-end">
        <Badge tone="info">{user.role.name}</Badge>
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" icon="badgeCheck" loading={saving} disabled={!dirty}>
          {t("account.save")}
        </Button>
      </div>
    </form>
  );
}

function AddressBook() {
  const { t } = useI18n();
  const notify = useNotify();
  const list = useAddresses();
  const del = useDeleteAddress();
  const setDefault = useSaveAddress();
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold">{t("orders.addressBook.title")}</h2>
        <Button size="sm" icon="plus" onClick={() => setEditing({})}>
          {t("orders.addressBook.add")}
        </Button>
      </div>
      {list.error && <ErrorBanner error={list.error} onRetry={() => list.refetch()} />}
      {list.isPending ? (
        <SkeletonRows rows={2} />
      ) : !list.data.length ? (
        <p className="rounded-card border border-dashed border-border p-6 text-center text-sm text-muted">{t("orders.addressBook.empty")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.data.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4 shadow-card">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {a.label || a.name}
                {a.isDefault && <Badge tone="success">{t("orders.addressBook.default")}</Badge>}
              </p>
              <address className="text-sm not-italic text-muted">
                {a.name} · {a.phone}
                <br />
                {a.address}
                {a.landmark && `, ${a.landmark}`}
                <br />
                {a.city}, {a.state} - {a.pincode}
              </address>
              <div className="mt-auto flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon="edit" onClick={() => setEditing(a)}>
                  {t("orders.addressBook.edit")}
                </Button>
                {!a.isDefault && (
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={setDefault.isPending && setDefault.variables?.id === a.id}
                    onClick={() => setDefault.mutate({ id: a.id, isDefault: true }, { onError: (e) => notify.error(e) })}
                  >
                    {t("orders.addressBook.makeDefault")}
                  </Button>
                )}
                <Button size="sm" variant="ghost" icon="trash" aria-label={t("orders.addressBook.delete")} onClick={() => setRemoving(a)} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <AddressDialog address={editing.id ? editing : null} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() =>
          del.mutate(removing.id, {
            onSuccess: () => {
              setRemoving(null);
              notify.success(t("orders.addressBook.deleted"));
            },
            onError: (e) => notify.error(e),
          })
        }
        danger
        title={t("orders.addressBook.deleteTitle")}
        message={t("orders.addressBook.deleteMessage")}
        confirmLabel={t("orders.addressBook.delete")}
      />
    </section>
  );
}

function AddressDialog({ address, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const save = useSaveAddress();
  const [form, setForm] = useState(() => (address ? toAddressForm(address) : { ...EMPTY_ADDRESS }));
  const [label, setLabel] = useState(address?.label || "");
  const [isDefault, setIsDefault] = useState(Boolean(address?.isDefault));
  // Backend galti "name" / "city" (bina prefix) -> AddressFields "addr.name" chahiye
  const raw = formErrors(save.error, t);
  const errors = Object.fromEntries(Object.entries(raw.fields).map(([k, v]) => [`addr.${k}`, v]));
  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { ...(address ? { id: address.id } : {}), ...form, label: label.trim() || null, isDefault },
      {
        onSuccess: () => {
          notify.success(t("orders.addressBook.saved"));
          onClose();
        },
        onError: (err) => !err.errors && notify.error(err),
      },
    );
  };
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={t(address ? "orders.addressBook.editTitle" : "orders.addressBook.addTitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="address-form" icon="badgeCheck" loading={save.isPending}>
            {t("orders.addressBook.save")}
          </Button>
        </>
      }
    >
      <form id="address-form" onSubmit={submit} className="space-y-4" noValidate>
        {raw.rest && <ErrorBanner error={raw.rest} />}
        <TextField label={t("orders.addressBook.label")} hint={t("orders.addressBook.labelHint")} value={label} maxLength={40} error={raw.fields.label} onChange={(e) => setLabel(e.target.value)} />
        <AddressFields value={form} onChange={setForm} errors={errors} prefix="addr" />
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="h-4 w-4 accent-[var(--aq-primary)]" />
          {t("orders.addressBook.makeDefault")}
        </label>
      </form>
    </Dialog>
  );
}
