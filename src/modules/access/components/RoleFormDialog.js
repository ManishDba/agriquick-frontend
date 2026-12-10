"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, SelectField, TextAreaField, TextField } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useSaveRole } from "../hooks/useAccessQueries";
import { SCOPES, formErrors } from "../utils";
import PermissionPicker from "./PermissionPicker";

const SUPER_ADMIN = "SUPER_ADMIN";
const CODE_FIELDS = { ROLE_EXISTS: "key", ROLE_IN_USE: "scope", ROLE_SYSTEM_LOCKED: "scope", PERMISSION_UNKNOWN: "permissions" };

/** Role banana / badalna (details + permissions ek hi jagah) */
export default function RoleFormDialog({ open, role, permissions, onClose, onSaved }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      title={role ? t("access.roles.form.editTitle") : t("access.roles.form.createTitle")}
      description={role ? role.key : undefined}
    >
      {open && <RoleForm key={role?.id ?? "new"} role={role} permissions={permissions} onClose={onClose} onSaved={onSaved} />}
    </Dialog>
  );
}

function RoleForm({ role, permissions, onClose, onSaved }) {
  const { t } = useI18n();
  const isEdit = Boolean(role);
  const isSuper = role?.key === SUPER_ADMIN;
  const scopeLocked = isEdit && (role.isSystem || role.userCount > 0);

  const [form, setForm] = useState({
    key: role?.key || "",
    name: role?.name || "",
    description: role?.description || "",
    scope: role?.scope || "shop",
    permissions: role?.permissions || [],
  });
  const save = useSaveRole();
  const saving = save.isPending;
  const error = save.error;
  const { fields, rest } = formErrors(error, t, CODE_FIELDS);

  const set = (field) => (e) => {
    const value = field === "key" ? e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "") : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    if (error) save.reset();
  };

  const submit = (e) => {
    e.preventDefault();
    const done = { onSuccess: (result) => onSaved(result?.role || role, t("access.roles.form.saved")) };
    if (!isEdit) return save.mutate({ data: form }, done);

    // Sirf jo badla wahi bhejo
    const details = {};
    if (form.name !== role.name) details.name = form.name;
    if (form.description !== (role.description || "")) details.description = form.description;
    if (!scopeLocked && form.scope !== role.scope) details.scope = form.scope;
    const permsChanged = !isSuper && form.permissions.join() !== [...role.permissions].sort().join();
    if (!Object.keys(details).length && !permsChanged) return onClose();

    save.mutate({ id: role.id, details, permissions: permsChanged ? form.permissions : null }, done);
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <ErrorBanner error={rest} />

      <div className="grid gap-4 sm:grid-cols-2">
        {!isEdit && (
          <TextField
            label={t("access.roles.form.key")}
            required
            autoFocus
            maxLength={50}
            placeholder="WAREHOUSE_STAFF"
            value={form.key}
            onChange={set("key")}
            hint={t("access.roles.form.keyHint")}
            error={fields.key}
            className="font-mono"
          />
        )}
        <TextField
          label={t("access.roles.form.name")}
          required
          autoFocus={isEdit}
          maxLength={100}
          placeholder={t("access.roles.form.namePlaceholder")}
          value={form.name}
          onChange={set("name")}
          error={fields.name}
        />
        <SelectField
          label={t("access.roles.form.scope")}
          required
          value={form.scope}
          onChange={set("scope")}
          disabled={scopeLocked}
          options={SCOPES.map((s) => ({ value: s, label: `${t(`access.scope.${s}`)} - ${t(`access.scope.${s}Hint`)}` }))}
          hint={scopeLocked ? t("access.roles.form.scopeLocked") : undefined}
          error={fields.scope}
        />
        <div className="sm:col-span-2">
          <TextAreaField
            label={t("access.roles.form.description")}
            maxLength={255}
            rows={2}
            value={form.description}
            onChange={set("description")}
            error={fields.description}
          />
        </div>
      </div>

      {isSuper ? (
        <p className="rounded-theme bg-surface-tint px-3 py-2 text-sm text-primary">{t("access.roles.superLocked")}</p>
      ) : (
        <div>
          <PermissionPicker
            permissions={permissions}
            value={form.permissions}
            onChange={(next) => setForm((f) => ({ ...f, permissions: next }))}
          />
          {fields.permissions && <p className="mt-2 text-xs text-danger">{fields.permissions}</p>}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? t("access.roles.form.save") : t("access.roles.form.create")}
        </Button>
      </div>
    </form>
  );
}
