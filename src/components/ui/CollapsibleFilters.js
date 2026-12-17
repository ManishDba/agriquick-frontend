"use client";

import { useState } from "react";
import { useI18n } from "@/i18n";
import Icon from "./Icon";

/**
 * List ke filters (dropdowns): phone par ek "Filters (n)" button ke peeche (ui/pwa_mobile_* - list pehle dikhe),
 * sm se badi screen par jaise the waise (wrapper "contents": parent ka flex / grid layout nahi badalta).
 * active = kitne filter lage hain (button par ginti).
 */
export default function CollapsibleFilters({ active = 0, children }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-3 sm:contents">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-11 items-center justify-between gap-2 rounded-theme border border-border bg-surface px-3 text-sm font-semibold sm:hidden"
      >
        <span className="flex items-center gap-2">
          <Icon name="filter" size={16} className="text-primary" />
          {t("common.filters")}
          {active > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] text-primary-foreground tabular-nums">{active}</span>}
        </span>
        <Icon name="chevronDown" size={16} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div className={`${open ? "flex" : "hidden"} flex-col gap-3 sm:contents`}>{children}</div>
    </div>
  );
}
