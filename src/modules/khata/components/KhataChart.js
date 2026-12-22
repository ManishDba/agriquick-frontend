"use client";

import { useState } from "react";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";

// Mahine-wise udhar vs wasooli: grouped bars (2 series, ek y-scale).
// Rang: --aq-chart-udhar / --aq-chart-collected (dataviz validator se light + dark mein jaanche).
// Pehchaan sirf rang se nahi: legend + hover/focus tooltip (naam + rakam) + table view.

const SERIES = [
  { key: "udhar", color: "var(--aq-chart-udhar)", labelKey: "khata.chart.udhar" },
  { key: "collected", color: "var(--aq-chart-collected)", labelKey: "khata.chart.collected" },
];

/** Upar ki seema: 1 / 2 / 2.5 / 5 x 10^n (gol, padhne layak) */
const niceMax = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v);
};

export default function KhataChart({ monthly }) {
  const { t, locale } = useI18n();
  const [active, setActive] = useState(null);
  const monthName = (m) => new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { month: "short", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));
  const money = (v) => formatMoney(v, locale);
  const max = niceMax(Math.max(...monthly.flatMap((m) => [m.udhar, m.collected])));
  const empty = monthly.every((m) => m.udhar === 0 && m.collected === 0);

  return (
    <section className="rounded-card border border-border bg-surface p-5 shadow-card" aria-labelledby="khata-chart-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="khata-chart-title" className="font-heading text-lg font-semibold sm:text-base">
            {t("khata.chart.title")}
          </h2>
          <p className="text-xs text-muted">{t("khata.chart.subtitle")}</p>
        </div>
        <ul className="flex gap-4 text-xs" aria-label={t("khata.chart.legend")}>
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
              {t(s.labelKey)}
            </li>
          ))}
        </ul>
      </div>

      {empty ? (
        <p className="py-10 text-center text-sm text-muted">{t("khata.chart.empty")}</p>
      ) : (
        <div className="relative mt-4">
          {/* Halki grid (recessive) + y labels */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40">
            {[1, 0.5, 0].map((f) => (
              <div key={f} className="absolute inset-x-0 border-t border-dashed border-border/70" style={{ top: `${(1 - f) * 100}%` }}>
                <span className="absolute -top-2 right-0 bg-surface pl-1 font-mono text-[10px] text-muted">{f === 0 ? "" : money(max * f).replace(/\.00$/, "")}</span>
              </div>
            ))}
          </div>
          <div className="relative flex h-40 items-end gap-1 pr-14 sm:gap-3" role="list" aria-label={t("khata.chart.title")}>
            {monthly.map((m, i) => (
              <div
                key={m.month}
                role="listitem"
                tabIndex={0}
                aria-label={`${monthName(m.month)}: ${t("khata.chart.udhar")} ${money(m.udhar)}, ${t("khata.chart.collected")} ${money(m.collected)}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className={`relative flex h-full flex-1 items-end justify-center gap-0.5 rounded-theme outline-none focus-visible:ring-2 focus-visible:ring-primary ${active === i ? "bg-surface-muted/70" : ""}`}
              >
                {SERIES.map((s) => (
                  <span
                    key={s.key}
                    className="w-3 rounded-t-[4px] sm:w-4"
                    style={{ height: `${(m[s.key] / max) * 100}%`, minHeight: m[s.key] > 0 ? 2 : 0, background: s.color }}
                  />
                ))}
                {active === i && (
                  <div role="tooltip" className="absolute bottom-full z-10 mb-2 w-max rounded-theme border border-border bg-surface px-3 py-2 text-xs shadow-raised">
                    <p className="mb-1 font-semibold">{monthName(m.month)}</p>
                    {SERIES.map((s) => (
                      <p key={s.key} className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5">
                          <span aria-hidden className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
                          {t(s.labelKey)}
                        </span>
                        <span className="font-mono tabular-nums">{money(m[s.key])}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-1 border-t border-border pr-14 pt-1 sm:gap-3" aria-hidden>
            {monthly.map((m) => (
              <span key={m.month} className="flex-1 text-center text-[11px] text-muted">
                {monthName(m.month)}
              </span>
            ))}
          </div>
        </div>
      )}

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-primary">{t("khata.chart.table")}</summary>
        <table className="mt-2 w-full text-xs">
          <thead className="text-muted">
            <tr>
              <th className="py-1 text-left font-semibold">{t("khata.chart.month")}</th>
              {SERIES.map((s) => (
                <th key={s.key} className="py-1 text-right font-semibold">
                  {t(s.labelKey)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthly.map((m) => (
              <tr key={m.month} className="border-t border-border">
                <td className="py-1">{monthName(m.month)}</td>
                <td className="py-1 text-right font-mono tabular-nums">{money(m.udhar)}</td>
                <td className="py-1 text-right font-mono tabular-nums">{money(m.collected)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
