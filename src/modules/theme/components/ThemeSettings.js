"use client";

import { useState } from "react";
import { BackLink, Button,
  ConfirmDialog,
  ErrorBanner,
  Icon,
  ImagePicker,
  PageHeader,
  SegmentedControl,
  SelectField,
  SkeletonRows,
  TextField,
  useNotify, } from "@/components/ui";
import { LogoUploader } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { buildTheme } from "@/theme/buildTheme";
import { COLOR_KEYS, FONT_OPTIONS, LAYOUT_OPTIONS, RADIUS_LIMITS } from "@/theme/theme.options";
import {
  useEffectiveTheme,
  useRemoveThemeAsset,
  useResetTheme,
  useSaveTheme,
  useThemeSettings,
  useUploadThemeAsset,
} from "../hooks/useThemeQueries";
import { draftToOverrides, layer, toDraft, toPayload } from "../utils";
import ColorField from "./ColorField";
import ThemePresets from "./ThemePresets";
import BannerEditor from "./BannerEditor";
import ThemePreview from "./ThemePreview";

/**
 * Theme settings screen.
 *   target = "platform" (SUPER_ADMIN)  |  { shopId } (SHOP_ADMIN apni shop; SUPER_ADMIN koi bhi)
 * Uploads (logo, favicon, banner image) turant save; baaki sab "Save" par.
 */
export default function ThemeSettings({ target }) {
  const settings = useThemeSettings(target);
  const isShop = target !== "platform";
  // Shop ki preview mein platform theme neeche (jo shop ne nahi badla wo platform jaisa dikhe)
  const platform = useEffectiveTheme(null, { enabled: isShop });

  if (settings.isPending || (isShop && platform.isPending)) {
    return (
      <div className="rounded-card border border-border bg-surface">
        <SkeletonRows rows={6} />
      </div>
    );
  }
  if (settings.error) return <ErrorBanner error={settings.error} onRetry={() => settings.refetch()} />;

  return (
    <ThemeEditor
      key={isShop ? `shop-${target.shopId}` : "platform"}
      target={target}
      settings={settings.data}
      platformTheme={isShop ? platform.data?.theme || {} : null}
    />
  );
}

function ThemeEditor({ target, settings, platformTheme }) {
  const { t } = useI18n();
  const notify = useNotify();
  const scope = settings.scope;
  const saved = settings.theme;

  const [draft, setDraft] = useState(() => toDraft(saved));
  const [removedBanners, setRemovedBanners] = useState([]);
  const [confirmReset, setConfirmReset] = useState(false);

  const save = useSaveTheme();
  const reset = useResetTheme();
  const upload = useUploadThemeAsset();
  const removeAsset = useRemoveThemeAsset();
  const { fields, rest } = formErrors(save.error, t);

  // Naye upload hue banners (server par hain, draft mein nahi) list mein jodo; hataye hue nahi
  const serverBanners = saved.banners || [];
  const images = Object.fromEntries(serverBanners.map((b) => [b.id, b.imageUrl]));
  const draftIds = new Set(draft.banners.map((b) => b.id));
  const banners = [
    ...draft.banners.filter((b) => images[b.id]),
    ...toDraft({ banners: serverBanners }).banners.filter((b) => !draftIds.has(b.id) && !removedBanners.includes(b.id)),
  ];
  const current = { ...draft, banners };
  const dirty =
    JSON.stringify(current) !== JSON.stringify(toDraft(saved)) || removedBanners.some((id) => images[id]);

  const update = (path, value) => {
    setDraft((d) => {
      const [group, key, sub] = path.split(".");
      if (!key) return { ...d, [group]: value };
      if (!sub) return { ...d, [group]: { ...d[group], [key]: value } };
      return { ...d, [group]: { ...d[group], [key]: { ...d[group][key], [sub]: value } } };
    });
    if (save.error) save.reset();
  };

  const setBanners = (next) => {
    const keep = new Set(next.map((b) => b.id));
    setRemovedBanners((r) => [...new Set([...r, ...banners.filter((b) => !keep.has(b.id)).map((b) => b.id)])]);
    setDraft((d) => ({ ...d, banners: next }));
  };

  // ---- Preview: jaisa sabko dikhega ----
  const brand =
    scope === "platform"
      ? { logoUrl: saved.brand.logoUrl, faviconUrl: saved.brand.faviconUrl }
      : { name: settings.shop.name, logoUrl: settings.shop.logoUrl || platformTheme?.brand?.logoUrl };
  const overrides = draftToOverrides(current, {
    brand,
    banners: current.banners.map((b) => ({ ...b, imageUrl: images[b.id] })),
  });
  const previewTheme = buildTheme(scope === "shop" ? layer(platformTheme, overrides) : overrides);
  // Khaali field mein kaunsa rang lagega (placeholder)
  const fallback = buildTheme(scope === "shop" ? platformTheme : {});

  const onSave = () =>
    save.mutate(
      { target, data: toPayload(current, scope) },
      {
        onSuccess: (data) => {
          setDraft(toDraft(data.theme));
          setRemovedBanners([]);
          notify.success(t("themeSettings.saved"));
        },
      }
    );

  const discard = () => {
    setDraft(toDraft(saved));
    setRemovedBanners([]);
    save.reset();
  };

  const uploadAsset = (kind, file, message = t("themeSettings.brand.uploaded")) =>
    upload.mutate({ target, kind, file }, { onSuccess: () => notify.success(message), onError: notify.error });

  // Naam: dikhe ya nahi + do rang (hare header par "Agri" + "Quick")
  const nameOptions = (
    <>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 self-end rounded-theme border border-border px-3 py-2">
        <input
          type="checkbox"
          checked={draft.brand.showName}
          onChange={(e) => update("brand.showName", e.target.checked)}
          className="h-5 w-5 shrink-0 accent-[var(--aq-primary)]"
        />
        <span>
          <span className="block text-sm font-semibold">{t("themeSettings.brand.showName")}</span>
          <span className="block text-xs text-muted">{t("themeSettings.brand.showNameHint")}</span>
        </span>
      </label>
      {draft.brand.showName && (
        <>
          <ColorField
            label={t("themeSettings.brand.nameColor")}
            hint={t("themeSettings.brand.nameColorHint")}
            value={draft.brand.nameColor}
            fallback="#ffffff"
            onChange={(v) => update("brand.nameColor", v)}
            error={fields["brand.nameColor"]}
          />
          <ColorField
            label={t("themeSettings.brand.nameAccent")}
            hint={t("themeSettings.brand.nameColorHint")}
            value={draft.brand.nameAccent}
            fallback={fallback.colors.light.accent}
            onChange={(v) => update("brand.nameAccent", v)}
            error={fields["brand.nameAccent"]}
          />
        </>
      )}
    </>
  );

  return (
    <div className="space-y-6 pb-24">
      <PageHeader
        eyebrow={scope === "shop" ? t("themeSettings.editingShop", { name: settings.shop.name }) : t("themeSettings.editingPlatform")}
        title={t("themeSettings.title")}
        description={scope === "shop" ? t("themeSettings.shopDescription") : t("themeSettings.platformDescription")}
        actions={
          <Button variant="dangerOutline" icon="trash" onClick={() => setConfirmReset(true)}>
            {t("themeSettings.reset")}
          </Button>
        }
      />
      <ErrorBanner error={rest} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)]">
        <div className="space-y-6">
          {/* Brand */}
          <Section icon="store" title={t("themeSettings.brand.title")}>
            {scope === "platform" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={t("themeSettings.brand.name")}
                  maxLength={60}
                  placeholder="AgriQuick"
                  value={draft.brand.name}
                  onChange={(e) => update("brand.name", e.target.value)}
                  error={fields["brand.name"]}
                />
                {nameOptions}
                <TextField
                  label={t("themeSettings.brand.tagline")}
                  maxLength={120}
                  placeholder={t("themeSettings.brand.taglinePlaceholder")}
                  value={draft.brand.tagline}
                  onChange={(e) => update("brand.tagline", e.target.value)}
                  error={fields["brand.tagline"]}
                />
                <AssetRow
                  label={t("themeSettings.brand.logo")}
                  hint={t("themeSettings.brand.logoHint")}
                  url={saved.brand.logoUrl}
                  busy={upload.isPending || removeAsset.isPending}
                  onUpload={(file) => uploadAsset("logo", file)}
                  onRemove={() =>
                    removeAsset.mutate(
                      { target, kind: "logo" },
                      { onSuccess: () => notify.success(t("themeSettings.brand.removed")), onError: notify.error }
                    )
                  }
                />
                <FaviconRow
                  url={saved.brand.faviconUrl}
                  target={target}
                  upload={upload}
                  removeAsset={removeAsset}
                  uploadAsset={uploadAsset}
                />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <p className="text-xs text-muted">{t("themeSettings.brand.shopNameHint")}</p>
                  <LogoUploader shop={settings.shop} canEdit />
                </div>
                {nameOptions}
                <TextField
                  label={t("themeSettings.brand.tagline")}
                  maxLength={120}
                  placeholder={platformTheme?.brand?.tagline || t("themeSettings.brand.taglinePlaceholder")}
                  value={draft.brand.tagline}
                  onChange={(e) => update("brand.tagline", e.target.value)}
                  error={fields["brand.tagline"]}
                />
                <FaviconRow
                  url={saved.brand.faviconUrl}
                  target={target}
                  upload={upload}
                  removeAsset={removeAsset}
                  uploadAsset={uploadAsset}
                />
              </div>
            )}
          </Section>

          {/* Taiyar themes (kheti ke rang) */}
          <Section icon="sprout" title={t("themeSettings.presets.title")} hint={t("themeSettings.presets.hint")}>
            <ThemePresets
              colors={draft.colors}
              fallback={fallback.colors.light}
              onPick={(colors) => update("colors", { light: { ...colors.light }, dark: { ...colors.dark } })}
            />
          </Section>

          {/* Rang */}
          <Section icon="palette" title={t("themeSettings.colors.title")} hint={t("themeSettings.colors.hint")}>
            {["light", "dark"].map((mode) => (
              <fieldset key={mode} className="space-y-3">
                <legend className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-secondary">
                  <Icon name={mode === "light" ? "sun" : "moon"} size={14} />
                  {t(`themeSettings.colors.${mode}`)}
                </legend>
                {mode === "dark" && <p className="text-xs text-muted">{t("themeSettings.colors.darkHint")}</p>}
                <div className="grid gap-4 sm:grid-cols-3">
                  {COLOR_KEYS.map((key) => (
                    <ColorField
                      key={key}
                      label={t(`themeSettings.colors.${key}`)}
                      hint={t(`themeSettings.colors.${key}Hint`)}
                      value={draft.colors[mode][key]}
                      fallback={(mode === "dark" ? previewTheme : fallback).colors[mode][key]}
                      onChange={(v) => update(`colors.${mode}.${key}`, v)}
                      error={fields[`colors.${mode}.${key}`]}
                    />
                  ))}
                </div>
              </fieldset>
            ))}
          </Section>

          {/* Fonts */}
          <Section icon="edit" title={t("themeSettings.typography.title")}>
            <div className="grid gap-4 sm:grid-cols-2">
              {["heading", "body"].map((key) => (
                <div key={key} className="space-y-2">
                  <SelectField
                    label={t(`themeSettings.typography.${key}`)}
                    value={draft.typography[key]}
                    onChange={(e) => update(`typography.${key}`, e.target.value)}
                    placeholder={t("themeSettings.typography.default")}
                    options={Object.entries(FONT_OPTIONS).map(([value, f]) => ({
                      value,
                      label: f.hindi ? `${f.label} (${t("themeSettings.typography.hindi")})` : f.label,
                    }))}
                    error={fields[`typography.${key}`]}
                  />
                  <p
                    className="rounded-theme bg-surface-muted px-3 py-2 text-sm"
                    style={{ fontFamily: previewTheme.typography[key] || undefined }}
                  >
                    {t("themeSettings.typography.sample")}
                  </p>
                </div>
              ))}
            </div>
          </Section>

          {/* Kone */}
          <Section icon="shield" title={t("themeSettings.shape.title")}>
            <div className="grid gap-6 sm:grid-cols-2">
              {Object.entries(RADIUS_LIMITS).map(([key, [min, max]]) => {
                const value = draft.radius[key] ?? Number.parseInt(fallback.radius[key], 10);
                return (
                  <label key={key} className="space-y-2">
                    <span className="flex items-center justify-between text-xs font-semibold tracking-wide">
                      {t(`themeSettings.shape.${key}`)}
                      <span className="font-mono text-muted">{value}px</span>
                    </span>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={value}
                      onChange={(e) => update(`radius.${key}`, Number(e.target.value))}
                      className="w-full accent-primary"
                    />
                    <span
                      aria-hidden
                      className="block h-10 border-2 border-primary bg-surface-tint"
                      style={{ borderRadius: `${value}px` }}
                    />
                    {fields[`radius.${key}`] && <span className="text-xs text-danger">{fields[`radius.${key}`]}</span>}
                  </label>
                );
              })}
            </div>
          </Section>

          {/* Layout + default mode */}
          <Section icon="menu" title={t("themeSettings.layout.title")}>
            <div className="grid gap-5">
              {Object.entries(LAYOUT_OPTIONS).map(([key, options]) => (
                <div key={key} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm font-semibold">{t(`themeSettings.layout.${key}`)}</span>
                  <SegmentedControl
                    label={t(`themeSettings.layout.${key}`)}
                    value={draft.layout[key] || options[0]}
                    onChange={(v) => update(`layout.${key}`, v)}
                    options={options.map((o) => ({ value: o, label: t(`themeSettings.layout.${o}`) }))}
                  />
                </div>
              ))}
              <div className="flex flex-col gap-2 border-t border-border pt-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-sm">
                  <span className="text-sm font-semibold">{t("themeSettings.mode.title")}</span>
                  <p className="text-xs text-muted">{t("themeSettings.mode.hint")}</p>
                </div>
                <SegmentedControl
                  label={t("themeSettings.mode.title")}
                  value={draft.defaultMode || "system"}
                  onChange={(v) => update("defaultMode", v)}
                  options={[
                    { value: "light", label: t("common.themeLight"), icon: "sun" },
                    { value: "dark", label: t("common.themeDark"), icon: "moon" },
                    { value: "system", label: t("common.themeSystem"), icon: "monitor" },
                  ]}
                />
              </div>
            </div>
          </Section>

          {/* Banners */}
          <Section icon="imagePlus" title={t("themeSettings.banners.title")}>
            <BannerEditor
              banners={banners}
              images={images}
              onChange={setBanners}
              onUpload={(file) => uploadAsset("banner", file, t("themeSettings.banners.added"))}
              uploading={upload.isPending}
              errors={fields}
              scope={scope}
            />
          </Section>
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <ThemePreview theme={previewTheme} />
        </div>
      </div>

      {/* Save bar: sirf jab kuch badla ho; phone par neeche ke tabs ke upar */}
      {dirty && (
        <div className="fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-[45] border-t border-border bg-surface/95 shadow-raised backdrop-blur lg:bottom-0">
          <div className="mx-auto flex max-w-(--aq-content-width) flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <p className="text-sm font-semibold">{t("themeSettings.unsaved")}</p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={discard} disabled={save.isPending}>
                {t("themeSettings.discard")}
              </Button>
              <Button onClick={onSave} loading={save.isPending}>
                {t("themeSettings.save")}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        danger
        title={t("themeSettings.resetTitle")}
        message={t("themeSettings.resetMessage")}
        confirmLabel={t("themeSettings.reset")}
        onConfirm={async () => {
          const data = await reset.mutateAsync({ target });
          setDraft(toDraft(data.theme));
          setRemovedBanners([]);
          notify.success(t("themeSettings.resetDone"));
        }}
      />
    </div>
  );
}

function FaviconRow({ url, target, upload, removeAsset, uploadAsset }) {
  const { t } = useI18n();
  const notify = useNotify();
  return (
    <AssetRow
      label={t("themeSettings.brand.favicon")}
      hint={t("themeSettings.brand.faviconHint")}
      url={url}
      small
      busy={upload.isPending || removeAsset.isPending}
      onUpload={(file) => uploadAsset("favicon", file)}
      onRemove={() =>
        removeAsset.mutate(
          { target, kind: "favicon" },
          { onSuccess: () => notify.success(t("themeSettings.brand.removed")), onError: notify.error }
        )
      }
    />
  );
}

/** Logo/favicon: chhoti tasveer + upload/badlo/hatao */
function AssetRow({ label, hint, url, small = false, busy, onUpload, onRemove }) {
  const { t } = useI18n();
  const size = small ? 40 : 64;
  return (
    <div className="flex items-center gap-3 rounded-theme border border-border p-3">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- upload kiya hua logo/favicon
        <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-theme bg-surface-muted object-contain" />
      ) : (
        <span
          style={{ width: size, height: size }}
          className="flex shrink-0 items-center justify-center rounded-theme bg-surface-muted text-muted"
        >
          <Icon name="imagePlus" />
        </span>
      )}
      <div className="min-w-0 space-y-1.5">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted">{hint}</p>
        <div className="flex flex-wrap gap-2">
          <ImagePicker disabled={busy} onSelect={onUpload}>
            {url ? t("themeSettings.brand.change") : t("themeSettings.brand.upload")}
          </ImagePicker>
          {url && (
            <Button size="sm" variant="ghost" icon="trash" disabled={busy} onClick={onRemove}>
              {t("themeSettings.brand.remove")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Section({ icon, title, hint, children }) {
  return (
    <section className="rounded-card border border-border bg-surface p-5 shadow-card">
      <h2 className="flex items-center gap-2 font-heading text-lg font-semibold sm:text-base">
        <Icon name={icon} className="text-primary" />
        {title}
      </h2>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}

/** Platform admin shop ki theme dekh raha ho to wapas shop page ka link */
export function BackToShop({ shopId }) {
  const { t } = useI18n();
  return (
    <BackLink href={`/dashboard/shops/details?id=${shopId}`}>{t("themeSettings.backToShop")}</BackLink>
  );
}
