"use client";

import { Button, ImagePicker, TextField } from "@/components/ui";
import { useI18n } from "@/i18n";
import { BANNER_LIMIT } from "@/theme/theme.options";

/**
 * Banners: image upload turant (server par), text/link/kram/chalu-band "Save" par.
 *   banners = draft list [{ id, title, subtitle, linkUrl, active }]; images = { id: imageUrl }
 */
export default function BannerEditor({ banners, images, onChange, onUpload, uploading, errors, scope }) {
  const { t } = useI18n();

  const update = (index, patch) => onChange(banners.map((b, i) => (i === index ? { ...b, ...patch } : b)));
  const move = (index, delta) => {
    const next = [...banners];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">
        {t("themeSettings.banners.hint", { max: BANNER_LIMIT })}
        {scope === "shop" && ` ${t("themeSettings.banners.shopHint")}`}
      </p>

      {banners.length === 0 && <p className="text-sm text-muted">{t("themeSettings.banners.empty")}</p>}

      <ol className="space-y-3">
        {banners.map((b, i) => (
          <li key={b.id} className="grid gap-3 rounded-theme border border-border p-3 md:grid-cols-[180px_minmax(0,1fr)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- upload kiya hua banner (storage URL) */}
            <img
              src={images[b.id]}
              alt=""
              className={`aspect-[3/1] w-full rounded-theme bg-surface-muted object-cover ${b.active ? "" : "opacity-40 grayscale"}`}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label={t("themeSettings.banners.titleLabel")}
                maxLength={80}
                value={b.title}
                onChange={(e) => update(i, { title: e.target.value })}
                error={errors[`banners.${i}.title`]}
              />
              <TextField
                label={t("themeSettings.banners.link")}
                maxLength={300}
                placeholder={t("themeSettings.banners.linkPlaceholder")}
                value={b.linkUrl}
                onChange={(e) => update(i, { linkUrl: e.target.value })}
                error={errors[`banners.${i}.linkUrl`]}
                className="font-mono"
              />
              <div className="sm:col-span-2">
                <TextField
                  label={t("themeSettings.banners.subtitle")}
                  maxLength={160}
                  value={b.subtitle}
                  onChange={(e) => update(i, { subtitle: e.target.value })}
                  error={errors[`banners.${i}.subtitle`]}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                <label className="mr-auto flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={b.active}
                    onChange={(e) => update(i, { active: e.target.checked })}
                    className="h-4 w-4 accent-primary"
                  />
                  {t("themeSettings.banners.active")}
                </label>
                <Button size="icon" variant="ghost" icon="arrowUp" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("themeSettings.banners.moveUp")} />
                <Button
                  size="icon"
                  variant="ghost"
                  icon="arrowDown"
                  disabled={i === banners.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label={t("themeSettings.banners.moveDown")}
                />
                <Button size="sm" variant="ghost" icon="trash" onClick={() => onChange(banners.filter((_, j) => j !== i))}>
                  {t("themeSettings.banners.remove")}
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ol>

      {banners.length < BANNER_LIMIT && (
        <ImagePicker icon="imagePlus" loading={uploading} onSelect={onUpload}>
          {t("themeSettings.banners.add")}
        </ImagePicker>
      )}
    </div>
  );
}
