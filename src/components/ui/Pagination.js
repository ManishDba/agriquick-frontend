"use client";

import Button from "./Button";
import { useI18n } from "@/i18n";

/** pagination = { page, limit, total, pages } (backend jaisa) */
export default function Pagination({ pagination, onPageChange, disabled }) {
  const { t } = useI18n();
  if (!pagination || pagination.total === 0) return null;
  const { page, limit, total, pages } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <nav
      aria-label={t("common.pagination")}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm"
    >
      <p className="text-muted">{t("common.showing", { from, to, total })}</p>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          icon="chevronLeft"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          {t("common.previous")}
        </Button>
        <span className="font-mono text-xs tabular-nums text-muted">
          {page} / {pages}
        </span>
        <Button size="sm" variant="secondary" disabled={disabled || page >= pages} onClick={() => onPageChange(page + 1)}>
          {t("common.next")}
        </Button>
      </div>
    </nav>
  );
}
