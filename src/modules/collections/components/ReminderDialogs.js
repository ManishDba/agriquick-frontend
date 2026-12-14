"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, Icon, SelectField, SkeletonRows, TextAreaField, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { useReminderPreview, useReminderSettings, useSaveReminderSettings, useSendReminder } from "../hooks/useCollectionsQueries";
import { CHANNELS, CHANNEL_ICON, LANGUAGES } from "../config/collectionsOptions";

/** Kisi khate ko reminder: raaste chuno (jo chalu + jinka number/email ho), sandesh dekho, note jodo */
export function SendReminderDialog({ account, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const preview = useReminderPreview(account.id);
  const send = useSendReminder();
  const [picked, setPicked] = useState(null); // null = abhi default nahi bana
  const [note, setNote] = useState("");
  const { fields, rest } = formErrors(send.error, t);

  const channels = preview.data?.channels || [];
  const why = (c) => (!c.enabled ? "disabled" : !c.available ? "notConfigured" : !c.recipient ? (c.channel === "email" ? "noEmail" : "noPhone") : c.optedOut ? "optedOut" : c.sentToday ? "sentToday" : null);
  const usable = channels.filter((c) => !why(c)).map((c) => c.channel);
  const chosen = picked ?? usable;
  const toggle = (c) => setPicked((p) => ((p ?? usable).includes(c) ? (p ?? usable).filter((x) => x !== c) : [...(p ?? usable), c]));

  const submit = () =>
    send.mutate(
      { accountId: account.id, channels: chosen, note },
      {
        onSuccess: (data) => {
          const ok = data.results.filter((r) => !r.duplicate && r.reminder.status !== "FAILED").map((r) => t(`collections.channel.${r.channel}`));
          const failed = data.results.filter((r) => r.reminder.status === "FAILED").map((r) => t(`collections.channel.${r.channel}`));
          if (ok.length) notify.success(t("collections.send.sent", { channels: ok.join(", ") }));
          if (failed.length) notify.error(t("collections.send.failed", { channels: failed.join(", ") }));
          onClose();
        },
      }
    );

  return (
    <Dialog
      open
      onClose={send.isPending ? () => {} : onClose}
      title={t("collections.send.title", { name: account.name })}
      description={t("collections.send.due", { amount: formatMoney(account.balance.outstanding, locale) })}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={send.isPending}>
            {t("common.cancel")}
          </Button>
          <Button icon="send" loading={send.isPending} disabled={!chosen.length || preview.isPending} onClick={submit}>
            {t("collections.send.confirm")}
          </Button>
        </>
      }
    >
      {preview.isPending ? (
        <SkeletonRows rows={3} />
      ) : preview.error ? (
        <ErrorBanner error={preview.error} onRetry={() => preview.refetch()} />
      ) : (
        <div className="space-y-4">
          <ErrorBanner error={rest} />
          <fieldset className="space-y-2">
            <legend className="mb-1 text-xs font-semibold tracking-wide">{t("collections.send.channels")}</legend>
            {channels.map((c) => {
              const reason = why(c);
              return (
                <label key={c.channel} className={`flex items-center gap-3 rounded-theme border border-border p-3 ${reason ? "opacity-60" : "cursor-pointer hover:border-primary"}`}>
                  <input type="checkbox" className="h-4 w-4 accent-primary" disabled={Boolean(reason)} checked={chosen.includes(c.channel)} onChange={() => toggle(c.channel)} />
                  <Icon name={CHANNEL_ICON[c.channel]} className="text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{t(`collections.channel.${c.channel}`)}</span>
                    <span className="block truncate text-xs text-muted">{reason ? t(`collections.send.why.${reason}`) : c.recipient}</span>
                  </span>
                </label>
              );
            })}
            {fields.channels && <p className="text-xs text-danger">{fields.channels}</p>}
          </fieldset>
          <div>
            <p className="mb-1 text-xs font-semibold tracking-wide">{t("collections.send.preview")}</p>
            <pre className="whitespace-pre-wrap rounded-theme bg-surface-muted p-3 font-sans text-sm">
              {preview.data.message.replace(/\n- [^\n]*$/, "")}
              {note && `\n${note}`}
              {preview.data.message.match(/\n- [^\n]*$/)?.[0]}
            </pre>
          </div>
          <TextAreaField label={t("collections.send.note")} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} error={fields.note} hint={t("collections.send.noteHint")} />
        </div>
      )}
    </Dialog>
  );
}

/** Shop ki reminder settings: raaste, apne aap reminder, kitne din pehle / har kitne din, bhasha */
export function ReminderSettingsDialog({ shopId, onClose }) {
  const { t } = useI18n();
  const settings = useReminderSettings({ shopId });
  return (
    <Dialog open onClose={onClose} title={t("collections.settings.title")} description={t("collections.settings.description")} size="md">
      {settings.isPending ? (
        <SkeletonRows rows={4} />
      ) : settings.error ? (
        <ErrorBanner error={settings.error} onRetry={() => settings.refetch()} />
      ) : (
        <SettingsForm initial={settings.data} shopId={shopId} onClose={onClose} />
      )}
    </Dialog>
  );
}

function SettingsForm({ initial, shopId, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const save = useSaveReminderSettings();
  const [form, setForm] = useState({
    channels: initial.channels,
    autoEnabled: initial.autoEnabled,
    beforeDueDays: String(initial.beforeDueDays),
    overdueEveryDays: String(initial.overdueEveryDays),
    language: initial.language,
  });
  const { fields, rest } = formErrors(save.error, t);
  const toggle = (c) => setForm((f) => ({ ...f, channels: f.channels.includes(c) ? f.channels.filter((x) => x !== c) : [...f.channels, c] }));

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ ...form, ...(shopId ? { shopId } : {}) }, { onSuccess: () => { notify.success(t("collections.settings.saved")); onClose(); } });
      }}
    >
      <ErrorBanner error={rest} />
      <fieldset className="space-y-2">
        <legend className="mb-1 text-xs font-semibold tracking-wide">{t("collections.settings.channels")}</legend>
        {CHANNELS.map((c) => {
          const provider = initial.availability[c];
          return (
            <label key={c} className="flex cursor-pointer items-center gap-3 rounded-theme border border-border p-3 hover:border-primary">
              <input type="checkbox" className="h-4 w-4 accent-primary" checked={form.channels.includes(c)} onChange={() => toggle(c)} />
              <Icon name={CHANNEL_ICON[c]} className="text-primary" />
              <span className="flex-1 text-sm font-semibold">{t(`collections.channel.${c}`)}</span>
              <span className={`text-xs ${provider ? "text-muted" : "text-danger"}`}>
                {provider ? t(`collections.settings.provider.${provider}`) : t("collections.settings.notConfigured")}
              </span>
            </label>
          );
        })}
        {fields.channels && <p className="text-xs text-danger">{fields.channels}</p>}
      </fieldset>

      <label className="flex items-start gap-3 rounded-theme bg-surface-muted p-3">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" checked={form.autoEnabled} onChange={(e) => setForm((f) => ({ ...f, autoEnabled: e.target.checked }))} />
        <span>
          <span className="block text-sm font-semibold">{t("collections.settings.auto")}</span>
          <span className="block text-xs text-muted">{t("collections.settings.autoHint")}</span>
        </span>
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TextField label={t("collections.settings.beforeDueDays")} inputMode="numeric" value={form.beforeDueDays} onChange={(e) => setForm((f) => ({ ...f, beforeDueDays: e.target.value }))} error={fields.beforeDueDays} />
        <TextField label={t("collections.settings.overdueEveryDays")} inputMode="numeric" value={form.overdueEveryDays} onChange={(e) => setForm((f) => ({ ...f, overdueEveryDays: e.target.value }))} error={fields.overdueEveryDays} />
        <SelectField label={t("collections.settings.language")} value={form.language} onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))} options={LANGUAGES.map((l) => ({ value: l, label: t(`collections.language.${l}`) }))} />
      </div>
      {!initial.deliveryCallback && <p className="text-xs text-muted">{t("collections.settings.noCallback")}</p>}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {t("collections.settings.save")}
        </Button>
      </div>
    </form>
  );
}
