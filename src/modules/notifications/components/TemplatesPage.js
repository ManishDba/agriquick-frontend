"use client";

import { useMemo, useRef, useState } from "react";
import { Badge, Button, ConfirmDialog, EmptyState, ErrorBanner, Icon, PageHeader, SegmentedControl, SkeletonRows, TextAreaField, TextField, controlClass, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { usePreviewTemplate, useResetTemplate, useSaveTemplate, useTemplateActive, useTemplates } from "../hooks/useNotifications";
import { CATEGORY_ICON, CHANNEL_ICON } from "../config/notificationOptions";

// Suchna ke sandesh (super admin): har suchna x raasta x bhasha ka text, raasta chalu / band, namoone se dekhna,
// wapas default. {variable} wahi jo suchna deti hai (galat naam backend rokta hai).
export default function TemplatesPage() {
  const { t } = useI18n();
  const templates = useTemplates();
  const [search, setSearch] = useState("");
  const [key, setKey] = useState(null);
  const list = useMemo(() => templates.data?.templates || [], [templates.data]);
  const filtered = list.filter((tpl) => !search || tpl.key.includes(search.toLowerCase()) || t(`notifications.templates.names.${tpl.key}`).toLowerCase().includes(search.toLowerCase()));
  const selected = list.find((tpl) => tpl.key === key) || filtered[0] || null;

  return (
    <div className="space-y-5">
      <PageHeader title={t("notifications.templates.title")} description={t("notifications.templates.description")} />
      {templates.error && <ErrorBanner error={templates.error} onRetry={() => templates.refetch()} />}
      {templates.isPending ? (
        <SkeletonRows />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
          <aside className="rounded-card border border-border bg-surface shadow-card">
            <div className="border-b border-border p-3">
              <label className="relative block">
                <span className="sr-only">{t("common.search")}</span>
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("notifications.templates.search")} className={`${controlClass} border-border pl-10`} />
              </label>
            </div>
            {/* Mobile: dropdown; badi screen: list */}
            <div className="p-3 lg:hidden">
              <select aria-label={t("notifications.templates.choose")} value={selected?.key || ""} onChange={(e) => setKey(e.target.value)} className={`${controlClass} border-border`}>
                {filtered.map((tpl) => (
                  <option key={tpl.key} value={tpl.key}>
                    {t(`notifications.category.${tpl.category}`)} · {t(`notifications.templates.names.${tpl.key}`)}
                  </option>
                ))}
              </select>
            </div>
            <ul className="hidden max-h-[70vh] overflow-y-auto p-2 lg:block">
              {filtered.map((tpl) => {
                const active = selected?.key === tpl.key;
                return (
                  <li key={tpl.key}>
                    <button
                      type="button"
                      onClick={() => setKey(tpl.key)}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-theme px-3 py-2 text-left text-sm transition-colors ${active ? "bg-surface-tint font-semibold text-primary" : "hover:bg-surface-muted"}`}
                    >
                      <Icon name={CATEGORY_ICON[tpl.category]} size={16} className="shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{t(`notifications.templates.names.${tpl.key}`)}</span>
                      {tpl.channels.some((c) => c.custom) && <span aria-label={t("notifications.templates.customized")} className="h-2 w-2 shrink-0 rounded-full bg-accent" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
          {selected ? <TemplateEditor key={selected.key} template={selected} locales={templates.data.locales} /> : <EmptyState icon="fileText" title={t("notifications.templates.none")} />}
        </div>
      )}
    </div>
  );
}

function TemplateEditor({ template, locales }) {
  const { t } = useI18n();
  const notify = useNotify();
  const [channel, setChannel] = useState(template.channels[0].channel);
  const [locale, setLocale] = useState(locales[0]);
  const current = template.channels.find((c) => c.channel === channel);
  const text = current.locales[locale];
  const [confirmReset, setConfirmReset] = useState(false);
  const setActive = useTemplateActive();
  const reset = useResetTemplate();
  const ref = { key: template.key, channel, locale };

  const toggle = () =>
    setActive.mutate(
      { key: template.key, channel, active: !current.active },
      {
        onSuccess: () => notify.success(t(current.active ? "notifications.templates.turnedOff" : "notifications.templates.turnedOn")),
        onError: (err) => notify.error(err),
      },
    );
  const doReset = () =>
    reset.mutate(ref, {
      onSuccess: () => {
        setConfirmReset(false);
        notify.success(t("notifications.templates.resetDone"));
      },
      onError: (err) => notify.error(err),
    });

  return (
    <section className="space-y-4 rounded-card border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
            <Icon name={CATEGORY_ICON[template.category]} size={14} />
            {t(`notifications.category.${template.category}`)}
          </p>
          <h2 className="font-heading text-lg font-bold">{t(`notifications.templates.names.${template.key}`)}</h2>
          <p className="font-mono text-xs text-muted">{template.key}</p>
        </div>
        {template.mandatory && (
          <Badge tone="info">
            <Icon name="lock" size={12} />
            {t("notifications.templates.mandatory")}
          </Badge>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <SegmentedControl
          label={t("notifications.templates.channel")}
          value={channel}
          onChange={setChannel}
          options={template.channels.map((c) => ({
            value: c.channel,
            label: t(`notifications.channel.${c.channel}`),
            icon: CHANNEL_ICON[c.channel],
          }))}
        />
        <SegmentedControl
          label={t("common.language")}
          value={locale}
          onChange={setLocale}
          options={locales.map((l) => ({
            value: l,
            label: l === "hi" ? "हिंदी" : "English",
          }))}
        />
      </div>

      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-theme px-3 py-2.5 text-sm ${current.active ? "bg-surface-tint" : "bg-surface-muted"}`}>
        <span className="flex items-center gap-2">
          <Icon name={current.active ? "badgeCheck" : "ban"} size={16} className={current.active ? "text-primary" : "text-muted"} />
          {t(current.active ? "notifications.templates.activeOn" : "notifications.templates.activeOff", { channel: t(`notifications.channel.${channel}`) })}
        </span>
        {!template.mandatory && (
          <Button size="sm" variant="secondary" loading={setActive.isPending} onClick={toggle}>
            {t(current.active ? "notifications.templates.turnOff" : "notifications.templates.turnOn")}
          </Button>
        )}
      </div>

      {/* key: raasta / bhasha / server ka text badla -> form naye sire se */}
      <TextForm key={`${channel}|${locale}|${text.title}|${text.body}`} template={template} reference={ref} text={text} custom={current.custom} onReset={() => setConfirmReset(true)} />

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={doReset}
        title={t("notifications.templates.resetTitle")}
        message={t("notifications.templates.resetMessage")}
        confirmLabel={t("notifications.templates.reset")}
      />
    </section>
  );
}

/** Ek raasta + bhasha ka text: likhna, variable jodna, namoone se dekhna, save */
function TextForm({ template, reference: ref, text, custom, onReset }) {
  const { t } = useI18n();
  const notify = useNotify();
  const [form, setForm] = useState({ title: text.title, body: text.body });
  const bodyRef = useRef(null);
  const save = useSaveTemplate();
  const preview = usePreviewTemplate();
  const errors = formErrors(save.error || preview.error, t).fields;
  const sms = ref.channel === "SMS" || ref.channel === "WHATSAPP";
  const dirty = form.title !== text.title || form.body !== text.body;
  const insert = (name) => {
    const el = bodyRef.current;
    const token = `{${name}}`;
    const at = el?.selectionStart ?? form.body.length;
    const next = form.body.slice(0, at) + token + form.body.slice(el?.selectionEnd ?? at);
    setForm((f) => ({ ...f, body: next }));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + token.length, at + token.length);
    });
  };
  const onSave = (e) => {
    e.preventDefault();
    save.mutate(
      { ...ref, ...form },
      {
        onSuccess: () => notify.success(t("notifications.templates.saved")),
        onError: (err) => !err.errors && notify.error(err),
      },
    );
  };

  return (
    <form onSubmit={onSave} className="space-y-4" noValidate>
      <TextField
        label={t(ref.channel === "EMAIL" ? "notifications.templates.subject" : "notifications.templates.titleField")}
        hint={sms ? t("notifications.templates.smsTitleHint") : null}
        value={form.title}
        maxLength={200}
        error={errors.title}
        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
      />
      <TextAreaField
        ref={bodyRef}
        label={t("notifications.templates.body")}
        hint={sms ? t("notifications.templates.smsHint", { count: form.body.length }) : null}
        rows={sms ? 4 : 6}
        value={form.body}
        error={errors.body}
        onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
      />
      <div>
        <p className="mb-1.5 text-xs font-semibold text-muted">{t("notifications.templates.variables")}</p>
        <div className="flex flex-wrap gap-1.5">
          {template.variables.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => insert(v)}
              className="rounded-full border border-border bg-surface-muted px-2.5 py-1 font-mono text-xs hover:border-primary hover:text-primary"
            >
              {`{${v}}`}
            </button>
          ))}
        </div>
      </div>

      {preview.data && (
        <div className="rounded-theme border border-dashed border-border bg-surface-muted/60 p-3 text-sm" aria-live="polite">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{t("notifications.templates.previewTitle")}</p>
          <p className="font-semibold">{preview.data.preview.title}</p>
          <p className="whitespace-pre-line text-muted">{preview.data.preview.body}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" icon="badgeCheck" loading={save.isPending} disabled={!dirty}>
          {t("notifications.templates.save")}
        </Button>
        <Button variant="secondary" icon="eye" loading={preview.isPending} onClick={() => preview.mutate({ ...ref, ...form })}>
          {t("notifications.templates.preview")}
        </Button>
        {custom && (
          <Button variant="ghost" icon="refresh" onClick={onReset}>
            {t("notifications.templates.reset")}
          </Button>
        )}
        {text.custom && <Badge tone="warning">{t("notifications.templates.customized")}</Badge>}
      </div>
    </form>
  );
}
