"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";

const SIZE = { sm: 14, md: 18, lg: 24, xl: 32 };

/** Sirf dikhana: 3.5 -> saadhe teen tare (bhara hissa chaudai se). Screen reader ko "5 mein se 3.5" */
export function StarRating({ value = 0, size = "md", className = "" }) {
  const { t } = useI18n();
  const px = SIZE[size];
  return (
    <span role="img" aria-label={t("reviews.stars.label", { value: Number(value).toFixed(1).replace(/\.0$/, "") })} className={`inline-flex items-center ${className}`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.max(0, Math.min(1, value - (n - 1)));
        return (
          <span key={n} aria-hidden className="relative inline-block" style={{ width: px, height: px }}>
            <span className="absolute inset-0 text-border">
              <Icon name="star" size={px} />
            </span>
            <span className="absolute inset-0 overflow-hidden text-accent [&_svg]:fill-current" style={{ width: `${fill * 100}%` }}>
              <Icon name="star" size={px} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Chhota: ★ 4.3 (12) - catalog card / list */
export function RatingBadge({ summary, className = "" }) {
  const { t } = useI18n();
  if (!summary?.count) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${className}`} title={t("reviews.stars.summary", { value: summary.average, count: summary.count })}>
      <StarRating value={summary.average} size="sm" />
      <span className="tabular-nums">{summary.average.toFixed(1)}</span>
      <span className="text-muted">({t("reviews.stars.count", { count: summary.count })})</span>
    </span>
  );
}

/** Chunna (radio group): teer / tap; bade touch target (mobile) */
export function StarInput({ value, onChange, error, label }) {
  const { t } = useI18n();
  const [hover, setHover] = useState(0);
  const name = useId();
  const shown = hover || value || 0;
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} onMouseEnter={() => setHover(n)} className="cursor-pointer rounded-theme p-1 focus-within:ring-2 focus-within:ring-primary">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" aria-label={t(`reviews.stars.word.${n}`)} />
            <span aria-hidden className={n <= shown ? "text-accent [&_svg]:fill-current" : "text-border"}>
              <Icon name="star" size={32} />
            </span>
          </label>
        ))}
        <span className="ml-2 text-sm font-semibold text-muted">{shown ? t(`reviews.stars.word.${shown}`) : ""}</span>
      </div>
      {error && <p className="mt-1 text-xs font-semibold text-danger">{error}</p>}
    </fieldset>
  );
}
