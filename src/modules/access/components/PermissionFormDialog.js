"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, TextField } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useSavePermission } from "../hooks/useAccessQueries";
import { formErrors } from "../utils";

const CODE_FIELDS = { PERMISSION_EXISTS: "key" };

/** Permission banana / badalna. Key sirf banate waqt (code isi key se jaanchta hai). */
export default function PermissionFormDialog({ open, permission, onClose, onSaved }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={permission ? t("access.permissions.form.editTitle") : t("access.permissions.form.createTitle")}
      description={permission ? permission.key : t("access.permissions.form.superNote")}
    >
      {open && <PermissionForm key={permission?.id ?? "new"} permission={permission} onClose={onClose} onSaved={onSaved} />}
    </Dialog>
  );
}

function PermissionForm({ permission, onClose, onSaved }) {
  const { t } = useI18n();
  const isEdit = Boolean(permission);
  const [form, setForm] = useState({
    key: permission?.key || "",
    description: permission?.description || "",
    group: permission?.group || "",
  });
  const save = useSavePermission();
  const saving = save.isPending;
  const error = save.error;
  const { fields, rest } = formErrors(error, t, CODE_FIELDS);

  const set = (field) => (e) => {
    const raw = e.target.value;
    const value = field === "key" ? raw.toLowerCase().replace(/[^a-z0-9_.]/g, "") : field === "group" ? raw.toLowerCase() : raw;
    setForm((f) => ({ ...f, [field]: value }));
    if (error) save.reset();
  };

  const submit = (e) => {
    e.preventDefault();
    let data = form;
    if (isEdit) {
      data = {};
      if (form.description !== (permission.description || "")) data.description = form.description;
      if (form.group !== (permission.group || "")) data.group = form.group;
      if (!Object.keys(data).length) return onClose();
    }
    save.mutate(
      { id: permission?.id, data },
      { onSuccess: (result) => onSaved(result.permission, t("access.permissions.form.saved")) }
    );
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <ErrorBanner error={rest} />
      {!isEdit && (
        <TextField
          label={t("access.permissions.form.key")}
          required
          autoFocus
          maxLength={100}
          placeholder="report.view"
          value={form.key}
          onChange={set("key")}
          hint={t("access.permissions.form.keyHint")}
          error={fields.key}
          className="font-mono"
        />
      )}
      <TextField
        label={t("access.permissions.form.description")}
        autoFocus={isEdit}
        maxLength={255}
        placeholder={t("access.permissions.form.descriptionPlaceholder")}
        value={form.description}
        onChange={set("description")}
        error={fields.description}
      />
      <TextField
        label={t("access.permissions.form.group")}
        maxLength={50}
        placeholder={form.key.split(".")[0] || "report"}
        value={form.group}
        onChange={set("group")}
        hint={t("access.permissions.form.groupHint")}
        error={fields.group}
        className="font-mono"
      />

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? t("access.permissions.form.save") : t("access.permissions.form.create")}
        </Button>
      </div>
    </form>
  );
}
