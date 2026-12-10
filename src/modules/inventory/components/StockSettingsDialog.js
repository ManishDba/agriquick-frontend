"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { useUpdateInventorySettings } from "../hooks/useInventoryQueries";

/** Shop ki stock settings: minus stock chalne do? default low stock alert */
export default function StockSettingsDialog({ open, settings, shopId, onClose }) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onClose={onClose} size="sm" title={t("inventory.settingsForm.title")}>
      {open && settings && <SettingsForm settings={settings} shopId={shopId} onClose={onClose} />}
    </Dialog>
  );
}

function SettingsForm({ settings, shopId, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const save = useUpdateInventorySettings();
  const [form, setForm] = useState({
    allowNegativeStock: settings.allowNegativeStock,
    defaultMinStock: String(settings.defaultMinStock),
  });
  const { fields, rest } = formErrors(save.error, t);

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(
          { ...form, shopId },
          {
            onSuccess: () => {
              notify.success(t("inventory.settingsForm.saved"));
              onClose();
            },
          }
        );
      }}
    >
      <ErrorBanner error={rest} />
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={form.allowNegativeStock}
          onChange={(e) => setForm((f) => ({ ...f, allowNegativeStock: e.target.checked }))}
          className="mt-0.5 h-4 w-4 accent-primary"
        />
        <span>
          <span className="block text-sm font-semibold">{t("inventory.settingsForm.allowNegative")}</span>
          <span className="block text-xs text-muted">{t("inventory.settingsForm.allowNegativeHint")}</span>
        </span>
      </label>
      <TextField
        label={t("inventory.settingsForm.defaultMin")}
        inputMode="decimal"
        value={form.defaultMinStock}
        onChange={(e) => setForm((f) => ({ ...f, defaultMinStock: e.target.value.replace(/[^\d.,]/g, "") }))}
        hint={t("inventory.settingsForm.defaultMinHint")}
        error={fields.defaultMinStock}
        className="font-mono"
      />
      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {t("inventory.settingsForm.save")}
        </Button>
      </div>
    </form>
  );
}
