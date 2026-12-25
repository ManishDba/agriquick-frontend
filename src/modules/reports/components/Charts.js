"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { SERIES_COLOR } from "../config/reportOptions";

// Reports ke chart + table (dataviz niyam): ek series = ek rang (--aq-chart-primary, light + dark jaancha),
// column <= 24px, 4px gol sira (baseline par seedha), 2px khaali jagah, halki solid grid, ek hi y-axis,
// hover / keyboard focus par tooltip, har chart ke saath table (wahi data).

/** Upar ki gol seema: 1 / 2 / 2.5 / 5 x 10^n */
const niceMax = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v);
};

/** Axis ke liye chhota: 12,500 -> 12.5K, 2,50,000 -> 2.5L (Indian) */
export const compact = (v, locale) => new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(v);

/** Period key -> padhne layak: 2026-12-14 | 2026-12 | 2026 (week: hafte ka pehla din) */
export const periodLabel = (key, groupBy, locale) => {
  const loc = locale === "hi" ? "hi-IN" : "en-IN";
  if (groupBy === "year") return key;
  if (groupBy === "month") return new Intl.DateTimeFormat(loc, { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}-01T00:00:00Z`));
  return new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`));
};

/**
 * Column chart (samay ke saath ek aankda). data: [{ key, label, value }]. format(v) -> text.
 * Minus value (jaise ghata) baseline ke neeche. Sabse bada column par hi value likhi (baaki tooltip / table mein).
 */
export function ColumnChart({ title, subtitle, data, format, height = 180, emptyText }) {
  const { locale } = useI18n();
  const [active, setActive] = useState(null);
  const id = useId();
  const values = data.map((d) => d.value);
  const top = niceMax(Math.max(0, ...values));
  const bottom = Math.min(0, ...values) < 0 ? -niceMax(-Math.min(...values)) : 0;
  const span = top - bottom;
  const y = (v) => ((top - v) / span) * 100; // % from top
  const zero = y(0);
  const peak = values.length ? values.indexOf(Math.max(...values)) : -1;
  const every = Math.max(1, Math.ceil(data.length / 8)); // x labels takraayein nahi
  const empty = !data.length || values.every((v) => !v);

  return (
    <figure className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5" aria-labelledby={`${id}-t`}>
      <figcaption>
        <p id={`${id}-t`} className="font-heading text-lg font-semibold sm:text-base">
          {title}
        </p>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </figcaption>
      {empty ? (
        <p className="py-10 text-center text-sm text-muted">{emptyText}</p>
      ) : (
        <div className="mt-4 flex gap-2">
          {/* y-axis */}
          <div aria-hidden className="relative w-12 shrink-0 text-right font-mono text-[10px] text-muted" style={{ height }}>
            {[top, (top + bottom) / 2, bottom].filter((v, i, a) => a.indexOf(v) === i).map((v) => (
              <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(v)}%` }}>
                {compact(v, locale)}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative" style={{ height }} onMouseLeave={() => setActive(null)}>
              {/* grid: hairline, solid, recessive */}
              {/* bottom aksar 0 hi hota hai (minus nahi): ek jaisi line do baar nahi (unique key) */}
              {[...new Set([top, (top + bottom) / 2, bottom, 0])].map((v) => (
                <div key={`g${v}`} aria-hidden className={`absolute inset-x-0 border-t ${v === 0 ? "border-muted/50" : "border-border/70"}`} style={{ top: `${y(v)}%` }} />
              ))}
              <ul className="absolute inset-0 flex" role="list">
                {data.map((d, i) => {
                  const positive = d.value >= 0;
                  const h = (Math.abs(d.value) / span) * 100;
                  return (
                    <li
                      key={d.key}
                      tabIndex={0}
                      aria-label={`${d.label}: ${format(d.value)}`}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                      className="relative flex h-full min-w-0 flex-1 justify-center outline-none focus-visible:bg-surface-muted/60"
                    >
                      <span
                        aria-hidden
                        className="absolute w-[70%] max-w-6"
                        style={{
                          background: SERIES_COLOR,
                          top: positive ? `${zero - h}%` : `${zero}%`,
                          height: `${Math.max(h, d.value ? 0.8 : 0)}%`,
                          borderRadius: positive ? "4px 4px 0 0" : "0 0 4px 4px",
                          opacity: active === null || active === i ? 1 : 0.55,
                        }}
                      />
                      {i === peak && d.value > 0 && active === null && (
                        <span aria-hidden className="absolute -translate-y-full whitespace-nowrap pb-0.5 font-mono text-[10px] font-semibold" style={{ top: `${zero - h}%` }}>
                          {compact(d.value, locale)}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {active !== null && (
                <div
                  role="status"
                  className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-theme border border-border bg-surface px-2.5 py-1.5 text-xs shadow-raised"
                  style={{ left: `${((active + 0.5) / data.length) * 100}%`, top: 0 }}
                >
                  <p className="whitespace-nowrap text-muted">{data[active].label}</p>
                  <p className="whitespace-nowrap font-mono font-semibold">{format(data[active].value)}</p>
                </div>
              )}
            </div>
            <div aria-hidden className="mt-1 flex">
              {data.map((d, i) => (
                <span key={d.key} className="min-w-0 flex-1 truncate text-center text-[10px] text-muted">
                  {i % every === 0 ? d.label : ""}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}

/** Ranked horizontal bars (product, category, tareeka...): naam + bar + value sire par. Ek rang. */
export function BarList({ title, subtitle, items, format, emptyText, action }) {
  const id = useId();
  const max = Math.max(0, ...items.map((i) => i.value));
  return (
    <section className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5" aria-labelledby={`${id}-t`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 id={`${id}-t`} className="font-heading text-lg font-semibold sm:text-base">
            {title}
          </h3>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {!items.length || max <= 0 ? (
        <p className="py-8 text-center text-sm text-muted">{emptyText}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {items.map((i) => (
            <li key={i.key} title={`${i.label}: ${format(i.value)}`}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{i.label}</span>
                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums">{format(i.value)}</span>
              </div>
              <span aria-hidden className="mt-1 block h-2 overflow-hidden rounded-full bg-surface-muted">
                <span className="block h-full rounded-full" style={{ width: `${Math.max(1, (Math.max(0, i.value) / max) * 100)}%`, background: SERIES_COLOR }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Ek aankda (KPI) */
export function StatTile({ icon, label, value, sub, warn, tone, action }) {
  const hue = tone ? `var(--aq-cat-${tone})` : null;
  return (
    <div className="flex items-start gap-3 rounded-card border border-border bg-surface p-3 shadow-card sm:p-4">
      <span
        aria-hidden
        className={`flex shrink-0 items-center justify-center ${hue ? "h-11 w-11 rounded-theme" : "h-9 w-9 rounded-full bg-surface-tint text-primary"}`}
        style={hue ? { background: `color-mix(in srgb, ${hue} 14%, transparent)`, color: hue } : undefined}
      >
        <Icon name={icon} size={hue ? 22 : 18} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-muted">{label}</p>
        <p className="truncate font-heading text-lg font-bold tabular-nums sm:text-xl">{value}</p>
        {sub && <p className={`truncate text-xs ${warn ? "text-danger" : "text-muted"}`}>{sub}</p>}
        {action && <div className="mt-1.5">{action}</div>}
      </div>
    </div>
  );
}

/** Backend ki table ({ name, columns, rows, totals }) - wahi jo PDF / Excel mein. Pehle 25 rows, phir "sab dikhao". */
export function DataTable({ table, title, labels = {} }) {
  const { t, locale } = useI18n();
  const [all, setAll] = useState(false);
  const shown = all ? table.rows : table.rows.slice(0, 25);
  const label = (c) => {
    const key = `reports.col.${c.key}`;
    const v = t(key);
    return labels[c.key] || (v === key ? c.label : v);
  };
  const cell = (v, type, key) => {
    if (v === null || v === undefined || v === "") return type === "text" ? "" : "–";
    if (type === "money") return formatMoney(v, locale);
    if (type === "number") return formatQty(v, locale);
    if (type === "percent") return `${Number(v).toFixed(1)}%`;
    if (type === "date") return formatDate(v, locale);
    const translated = t(`reports.value.${key}.${v}`);
    return translated.startsWith("reports.value.") ? String(v) : translated;
  };
  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <h3 className="border-b border-border px-4 py-3 font-heading text-lg font-semibold sm:text-base">{title || table.name}</h3>
      {!table.rows.length ? (
        <p className="px-4 py-8 text-center text-sm text-muted">{t("reports.noData")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-sm">
            <thead className="bg-surface-muted/60 text-xs text-muted">
              <tr>
                {table.columns.map((c) => (
                  <th key={c.key} scope="col" className={`whitespace-nowrap px-3 py-2 font-semibold ${c.type === "text" || c.type === "date" ? "text-left" : "text-right"}`}>
                    {label(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map((r, i) => (
                <tr key={i} className="hover:bg-surface-muted/40">
                  {table.columns.map((c) => (
                    <td key={c.key} className={`whitespace-nowrap px-3 py-2 ${c.type === "text" || c.type === "date" ? "text-left" : "text-right font-mono tabular-nums"} ${typeof r[c.key] === "number" && r[c.key] < 0 ? "text-danger" : ""}`}>
                      {cell(r[c.key], c.type, c.key)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {table.totals && (
              <tfoot className="border-t-2 border-border bg-surface-muted/40 font-semibold">
                <tr>
                  {table.columns.map((c, i) => (
                    <td key={c.key} className={`whitespace-nowrap px-3 py-2 ${c.type === "text" || c.type === "date" ? "text-left" : "text-right font-mono tabular-nums"}`}>
                      {i === 0 ? t("reports.total") : cell(table.totals[c.key], c.type, c.key)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
      {table.rows.length > 25 && (
        <button type="button" onClick={() => setAll((a) => !a)} className="w-full border-t border-border py-2.5 text-sm font-semibold text-primary hover:bg-surface-muted">
          {all ? t("reports.showLess") : t("reports.showAll", { count: table.rows.length })}
        </button>
      )}
    </section>
  );
}
