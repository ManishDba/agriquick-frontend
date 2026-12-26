"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, SelectField, TextField } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useSaveUser, useUserFormOptions, useUsers } from "../hooks/useAccessQueries";
import { formErrors } from "../utils";

// Business errors jo kisi ek field se jude hain
const CODE_FIELDS = {
  EMAIL_TAKEN: "email",
  PHONE_TAKEN: "phone",
  ROLE_NOT_ALLOWED: "roleKey",
  ROLE_NOT_FOUND: "roleKey",
  SHOP_REQUIRED: "shopId",
  SHOP_NOT_FOUND: "shopId",
  SELF_ROLE_CHANGE: "roleKey",
};

/**
 * User banana / badalna. Doosre modules bhi use karte hain (jaise shop page: "Add shop admin").
 *   user     = edit ke liye (na ho to naya user)
 *   defaults = naye user ke liye pehle se bhara { roleKey, shopId }
 * Kaunse roles/shops de sakte ho, ye backend batata hai (useUserFormOptions, cached).
 */
export default function UserFormDialog({ open, user, defaults, me, onClose, onSaved }) {
  const { t } = useI18n();
  const title = user ? t("access.users.form.editTitle") : t("access.users.form.createTitle");
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={user ? user.email : t("access.users.form.createDescription")}
    >
      {open && <UserForm key={user?.id ?? "new"} user={user} defaults={defaults} me={me} onClose={onClose} onSaved={onSaved} />}
    </Dialog>
  );
}

function UserForm({ user, defaults, me, onClose, onSaved }) {
  const { t } = useI18n();
  const { data: options } = useUserFormOptions();
  const isEdit = Boolean(user);
  const isSelf = isEdit && user.id === me.id;
  const isPlatform = me.role.scope === "platform";

  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    roleKey: user?.role?.key || defaults?.roleKey || "",
    shopId: String(user?.shopId ?? defaults?.shopId ?? ""),
  });
  const save = useSaveUser();
  const error = save.error;
  const saving = save.isPending;

  // Jo role ye admin de sakta hai + user ka abhi wala role (taaki select khaali na dikhe)
  const roles = [...(options?.roles || [])];
  if (user?.role && !roles.some((r) => r.key === user.role.key)) roles.push(user.role);
  const shops = options?.shops || [];
  const selectedRole = roles.find((r) => r.key === form.roleKey);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (error) save.reset();
  };

  const { fields, rest } = formErrors(error, t, CODE_FIELDS);

  const payload = () => {
    const shopId = form.shopId ? Number(form.shopId) : null;
    if (!isEdit) return { name: form.name, email: form.email, phone: form.phone, roleKey: form.roleKey, shopId };

    // Edit: sirf jo badla wahi bhejo
    const changes = {};
    if (form.name !== (user.name || "")) changes.name = form.name;
    if (form.phone !== (user.phone || "")) changes.phone = form.phone;
    if (!isSelf) {
      if (form.roleKey !== user.role?.key) changes.roleKey = form.roleKey;
      if (shopId !== (user.shopId ?? null)) changes.shopId = shopId;
    }
    return changes;
  };

  const submit = (e) => {
    e.preventDefault();
    const data = payload();
    if (isEdit && Object.keys(data).length === 0) return onClose();

    save.mutate(
      { id: user?.id, data },
      {
        onSuccess: (result) =>
          onSaved(result.user, isEdit ? t("access.users.form.updated") : t("access.users.form.created")),
      }
    );
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <ErrorBanner error={rest} />

      <TextField
        label={t("access.users.form.name")}
        required
        autoFocus
        autoComplete="off"
        maxLength={150}
        placeholder={t("access.users.form.namePlaceholder")}
        value={form.name}
        onChange={set("name")}
        error={fields.name}
      />

      <TextField
        label={t("access.users.form.email")}
        required={!isEdit}
        type="email"
        inputMode="email"
        autoComplete="off"
        placeholder="ramesh@example.com"
        value={form.email}
        onChange={set("email")}
        disabled={isEdit}
        hint={t("access.users.form.emailHint")}
        error={fields.email}
            rule="email"
      />

      <TextField
        label={t("access.users.form.phone")}
        type="tel"
        inputMode="tel"
        autoComplete="off"
        placeholder="98220 45190"
        value={form.phone}
        onChange={set("phone")}
        hint={t("access.users.form.phoneHint")}
        error={fields.phone}
            rule="phone"
        className="font-mono"
      />

      <SelectField
        label={t("access.users.form.role")}
        required
        value={form.roleKey}
        onChange={set("roleKey")}
        disabled={isSelf}
        placeholder={t("access.users.form.rolePlaceholder")}
        options={roles.map((r) => ({ value: r.key, label: `${r.name} · ${t(`access.scope.${r.scope}`)}` }))}
        hint={selectedRole ? t(`access.scope.${selectedRole.scope}Hint`) : undefined}
        error={fields.roleKey}
      />

      <ShopField
        role={selectedRole}
        isPlatform={isPlatform}
        isSelf={isSelf}
        shops={shops}
        value={form.shopId}
        onChange={set("shopId")}
        error={fields.shopId}
      />

      {isSelf && <p className="rounded-theme bg-surface-muted px-3 py-2 text-xs text-muted">{t("access.users.form.selfNote")}</p>}

      {/* Email ka account pehle se (jaise customer bankar login kar chuka): wahi account is role / shop mein do */}
      {!isEdit && error?.code === "EMAIL_TAKEN" && (
        <ExistingAccount
          email={form.email.trim().toLowerCase()}
          me={me}
          roleName={selectedRole?.name}
          shopName={shops.find((x) => String(x.id) === form.shopId)?.name}
          saving={saving}
          onAssign={(existing) =>
            save.mutate(
              { id: existing.id, data: { roleKey: form.roleKey, shopId: form.shopId ? Number(form.shopId) : null } },
              { onSuccess: (result) => onSaved(result.user, t("access.users.form.existingDone")) }
            )
          }
        />
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? t("access.users.form.save") : t("access.users.form.create")}
        </Button>
      </div>
    </form>
  );
}

/** Shop chunna role ke scope aur admin ke scope par nirbhar hai */
function ShopField({ role, isPlatform, isSelf, shops, value, onChange, error }) {
  const { t } = useI18n();
  if (!role) return null;

  if (role.scope === "platform") {
    return <p className="text-xs text-muted">{t("access.users.form.shopNotNeeded")}</p>;
  }
  if (!isPlatform) {
    return (
      <p className="rounded-theme bg-surface-tint px-3 py-2 text-xs text-primary">
        {t("access.users.form.shopFixed")}
        {shops[0] && <strong className="ml-1">{shops[0].name}</strong>}
      </p>
    );
  }
  return (
    <SelectField
      label={t("access.users.form.shop")}
      required={role.scope === "shop"}
      value={value}
      onChange={onChange}
      disabled={isSelf}
      placeholder={role.scope === "shop" ? t("access.users.form.shopPlaceholder") : t("access.users.form.shopOptional")}
      options={shops.map((s) => ({ value: String(s.id), label: s.name }))}
      error={error}
    />
  );
}

/** EMAIL_TAKEN par: maujooda account dikhao (apne dekhne ke daayre mein) + use is role / shop mein dene ka button */
function ExistingAccount({ email, me, roleName, shopName, saving, onAssign }) {
  const { t } = useI18n();
  const users = useUsers({ search: email, page: 1, limit: 5 });
  const existing = users.data?.users?.find((u) => (u.email || "").toLowerCase() === email);
  if (users.isPending || !existing) return null;
  const isMe = existing.id === me.id;
  return (
    <div role="status" className="space-y-2 rounded-theme border border-border bg-surface-muted px-3 py-3 text-sm">
      <p className="font-semibold">{t("access.users.form.existingTitle")}</p>
      <p className="text-muted">
        {t("access.users.form.existingInfo", { name: existing.name || existing.email, role: existing.role?.name || "-", shop: existing.shop?.name || "-" })}
      </p>
      {isMe ? (
        <p className="text-xs text-muted">{t("access.users.form.selfNote")}</p>
      ) : (
        <Button size="sm" icon="userPlus" loading={saving} disabled={!roleName} onClick={() => onAssign(existing)}>
          {shopName ? t("access.users.form.existingAssign", { role: roleName || "", shop: shopName }) : t("access.users.form.existingAssignNoShop", { role: roleName || "" })}
        </Button>
      )}
    </div>
  );
}
