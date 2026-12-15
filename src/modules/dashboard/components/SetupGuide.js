"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Icon } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { useSetupGuide } from "../hooks/useDashboard";

// Shop admin: dukaan chalane ke steps kram se (catalog -> stock -> bikri). Har step ho gaya ya nahi backend ginti se.
// Sab zaroori steps ho jaayein to chhoti patti (kholkar dekh sakte hain).
const ICON = {
  shopProfile: "store",
  categories: "folderTree",
  brands: "badgeCheck",
  products: "package",
  suppliers: "truck",
  stock: "warehouse",
  deliveryPartners: "navigation",
  firstOrder: "cart",
};

export default function SetupGuide() {
  const { t } = useI18n();
  const { can } = useAuth();
  const guide = useSetupGuide();
  const [open, setOpen] = useState(null); // null = apne aap (adhoori ho to khuli)
  if (!guide.data) return null;
  const g = guide.data;
  const expanded = open ?? !g.complete;
  const allowed = (s) => (s.permission ? can(s.permission) : true) && (!s.anyPermission || s.anyPermission.some(can));
  const linkFor = (s) => (allowed(s) ? s.href : s.alt && can(s.alt.permission) ? s.alt.href : null);
  const percent = Math.round((g.done / Math.max(1, g.total)) * 100);

  return (
    <section aria-labelledby="setup-guide" className="rounded-card border border-border bg-surface shadow-card">
      <button type="button" onClick={() => setOpen(!expanded)} aria-expanded={expanded} className="flex w-full flex-wrap items-center gap-3 p-4 text-left sm:p-5">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary">
          <Icon name={g.complete ? "badgeCheck" : "navigation"} size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span id="setup-guide" className="block font-heading text-lg font-semibold">
            {g.complete ? t("dashboard.setup.doneTitle") : t("dashboard.setup.title")}
          </span>
          <span className="block text-sm text-muted">{g.complete ? t("dashboard.setup.doneHint") : t("dashboard.setup.hint")}</span>
        </span>
        <span className="flex items-center gap-3">
          <span className="text-sm font-semibold tabular-nums">{t("dashboard.setup.progress", { done: g.done, total: g.total })}</span>
          <Icon name={expanded ? "chevronDown" : "chevronRight"} size={18} className="text-muted" />
        </span>
        <span className="h-2 w-full overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t("dashboard.setup.title")}>
          <span className="block h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
        </span>
      </button>

      {expanded && (
        <ol className="divide-y divide-border border-t border-border">
          {g.steps.map((s) => {
            const href = linkFor(s);
            const isNext = s.key === g.next;
            return (
              <li key={s.key} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5 ${isNext ? "bg-surface-tint/60" : ""}`}>
                <span
                  aria-hidden
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${s.done ? "bg-success-container text-success" : isNext ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted"}`}
                >
                  {s.done ? <Icon name="badgeCheck" size={16} /> : s.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">
                    <Icon name={ICON[s.key]} size={16} className="text-muted" />
                    {t(`dashboard.setup.steps.${s.key}.title`)}
                    {s.optional && <Badge>{t("dashboard.setup.optional")}</Badge>}
                    {isNext && <Badge tone="info">{t("dashboard.setup.next")}</Badge>}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted">{t(`dashboard.setup.steps.${s.key}.desc`)}</span>
                  {s.done && s.key !== "shopProfile" && <span className="mt-0.5 block text-xs font-semibold text-success">{t("dashboard.setup.count", { count: s.count })}</span>}
                </span>
                <span className="sr-only">{s.done ? t("dashboard.setup.statusDone") : t("dashboard.setup.statusTodo")}</span>
                {href && (
                  <Link
                    href={href}
                    className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-theme px-3 py-2 text-sm font-semibold transition-colors ${
                      isNext ? "bg-primary text-primary-foreground hover:bg-secondary hover:text-secondary-foreground" : "border border-border bg-surface text-text hover:border-primary hover:text-primary"
                    }`}
                  >
                    {s.done ? t("dashboard.setup.open") : t(`dashboard.setup.steps.${s.key}.action`)}
                    <Icon name="chevronRight" size={16} />
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
