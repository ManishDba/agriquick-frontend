"use client";

import Button from "./Button";
import Icon from "./Icon";
import { useI18n } from "@/i18n";

// Page/section ki haalat: khaali, error, loading. Har module ek jaisa dikhaye.

/** Backend error (ApiError) ko Hindi/English mein */
export function ErrorBanner({ error, onRetry }) {
  const { t, tError } = useI18n();
  if (!error) return null;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-theme bg-danger-container px-3 py-2 text-sm text-danger"
    >
      <span>{tError(error)}</span>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon = "search", title, message, action }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-tint text-primary">
        <Icon name={icon} size={22} />
      </span>
      <p className="font-semibold">{title}</p>
      {message && <p className="max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Data aate tak dhundhli lines (layout na hile) */
export function SkeletonRows({ rows = 5 }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-label={t("common.loading")} className="divide-y divide-border">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <span className="h-9 w-9 animate-pulse rounded-full bg-surface-muted" />
          <span className="h-3 flex-1 animate-pulse rounded bg-surface-muted" />
          <span className="hidden h-3 w-24 animate-pulse rounded bg-surface-muted sm:block" />
        </div>
      ))}
    </div>
  );
}
