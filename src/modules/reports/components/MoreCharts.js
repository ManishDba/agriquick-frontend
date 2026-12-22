"use client";

import { useId, useState } from "react";
import { useI18n } from "@/i18n";
import { SERIES_COLOR } from "../config/reportOptions";
import { compact } from "./Charts";
// (compact: y-axis ke chhote label)

// Dashboard ke chart (dataviz niyam): ek y-axis, 2px line, 8px+ marker surface ring ke saath, hover / keyboard par
// crosshair + tooltip; hissa-dikhane ke liye patli khandit patti (donut nahi) + naam / aankda / % wali list;
// anupaat (success rate, margin) ke liye meter. Rang: --aq-cat-1..8 (validator se jaancha kram - badlo nahi).

/** Categorical rang, tay kram (cycle nahi): 9wan ho to "Other" mein jodo */
export const catColor = (i) => `var(--aq-cat-${Math.min(i, 7) + 1})`;

const niceMax = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v);
};

function CardHead({ id, title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <p id={id} className="font-heading text-lg font-semibold sm:text-base">
          {title}
        </p>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/**
 * Area chart (samay ke saath ek series). data: [{ key, label, value }]. Sabse ooncha bindu par hi value likhi;
 * baaki hover / teer-kunji (←/→) se tooltip mein.
 */
export function AreaChart({ title, subtitle, data, format, height = 200, emptyText, action }) {
  const { locale } = useI18n();
  const id = useId();
  const [active, setActive] = useState(null);
  const values = data.map((d) => Math.max(0, d.value));
  const top = niceMax(Math.max(0, ...values));
  const n = data.length;
  const x = (i) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v) => 100 - (Math.max(0, v) / top) * 100;
  const peak = n ? values.indexOf(Math.max(...values)) : -1;
  const every = Math.max(1, Math.ceil(n / 7));
  const empty = !n || values.every((v) => !v);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");
  const area = `${line} L${x(n - 1)},100 L${x(0)},100 Z`;
  const gradient = `${id}-g`.replace(/:/g, "");

  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left) / r.width) * (n - 1));
    setActive(Math.max(0, Math.min(n - 1, n === 1 ? 0 : i)));
  };
  const keys = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setActive((a) => Math.max(0, Math.min(n - 1, (a ?? (e.key === "ArrowLeft" ? n : -1)) + (e.key === "ArrowLeft" ? -1 : 1))));
  };
  const point = active ?? null;
  // Tooltip kinare par kat na jaye
  const tipX = point === null ? 0 : x(point);
  const tipShift = tipX < 15 ? "0%" : tipX > 85 ? "-100%" : "-50%";

  return (
    <figure className="h-full rounded-card border border-border bg-surface p-4 shadow-card sm:p-5" aria-labelledby={id}>
      <CardHead id={id} title={title} subtitle={subtitle} action={action} />
      {empty ? (
        <p className="py-12 text-center text-sm text-muted">{emptyText}</p>
      ) : (
        <div className="mt-4 flex gap-2">
          <div aria-hidden className="relative w-11 shrink-0 text-right font-mono text-[10px] tabular-nums text-muted" style={{ height }}>
            {[top, top / 2, 0].map((v) => (
              <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(v)}%` }}>
                {compact(v, locale)}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div
              role="img"
              tabIndex={0}
              aria-label={`${title}: ${data.map((d) => `${d.label} ${format(d.value)}`).join(", ")}`}
              className="relative cursor-crosshair rounded-theme outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              style={{ height }}
              onMouseMove={pick}
              onMouseLeave={() => setActive(null)}
              onKeyDown={keys}
              onBlur={() => setActive(null)}
            >
              {[top, top / 2, 0].map((v) => (
                <div key={v} aria-hidden className={`absolute inset-x-0 border-t ${v === 0 ? "border-muted/50" : "border-border/70"}`} style={{ top: `${y(v)}%` }} />
              ))}
              <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
                <defs>
                  <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={SERIES_COLOR} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={SERIES_COLOR} stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {n > 1 && <path d={area} fill={`url(#${gradient})`} />}
                <path d={line} fill="none" stroke={SERIES_COLOR} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </svg>
              {/* Peak ka label (hover na ho tab) */}
              {point === null && peak >= 0 && (
                <>
                  <span aria-hidden className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface" style={{ left: `${x(peak)}%`, top: `${y(data[peak].value)}%`, background: SERIES_COLOR }} />
                  <span aria-hidden className="absolute -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded-theme bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground shadow-card" style={{ left: `${Math.min(92, Math.max(8, x(peak)))}%`, top: `${y(data[peak].value)}%` }}>
                    {format(data[peak].value)}
                  </span>
                </>
              )}
              {point !== null && (
                <>
                  <div aria-hidden className="absolute inset-y-0 border-l border-dashed border-muted/60" style={{ left: `${x(point)}%` }} />
                  <span aria-hidden className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface" style={{ left: `${x(point)}%`, top: `${y(data[point].value)}%`, background: SERIES_COLOR }} />
                  <div role="status" className="pointer-events-none absolute top-0 z-10 rounded-theme border border-border bg-surface px-2.5 py-1.5 text-xs shadow-raised" style={{ left: `${tipX}%`, transform: `translateX(${tipShift})` }}>
                    <p className="whitespace-nowrap text-muted">{data[point].label}</p>
                    <p className="whitespace-nowrap font-mono font-semibold">{format(data[point].value)}</p>
                  </div>
                </>
              )}
              {/* Akela bindu: line nahi banti, dot dikhao */}
              {n === 1 && point === null && <span aria-hidden className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface" style={{ left: "50%", top: `${y(data[0].value)}%`, background: SERIES_COLOR }} />}
            </div>
            <div aria-hidden className="relative mt-1.5 h-4">
              {data.map((d, i) =>
                i % every === 0 || i === n - 1 ? (
                  <span key={d.key} className="absolute whitespace-nowrap text-[10px] text-muted" style={{ left: `${x(i)}%`, transform: `translateX(${i === 0 ? "0" : i === n - 1 ? "-100%" : "-50%"})` }}>
                    {i === n - 1 || n - 1 - i >= every / 2 ? d.label : ""}
                  </span>
                ) : null,
              )}
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}

/**
 * Donut: har hissa ek chaap (2px khaali jagah), beech mein kul. Hover / focus par wahi hissa ubhra, baaki halke.
 */
function Donut({ parts, total, active, onActive, totalText, totalLabel, size = 148 }) {
  const R = 42;
  const C = 2 * Math.PI * R;
  const gap = parts.length > 1 ? 1.2 : 0; // hisson ke beech surface ki jagah
  // Har hisse ki shuruaat (pehle se jodkar)
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((sum, q) => sum + (q.value / total) * C, 0));
  const shown = active ? parts.find((p) => p.key === active) : null;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} onMouseLeave={() => onActive(null)}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--aq-surface-muted)" strokeWidth="13" />
        {parts.map((p, i) => {
          const len = (p.value / total) * C;
          const dash = Math.max(0.6, len - gap);
          const el = (
            <circle
              key={p.key}
              cx="50"
              cy="50"
              r={R}
              fill="none"
              stroke={p.color}
              strokeWidth={active === p.key ? 16 : 13}
              strokeDasharray={`${dash} ${C - dash}`}
              strokeDashoffset={-starts[i]}
              onMouseEnter={() => onActive(p.key)}
              className="cursor-pointer transition-[stroke-width,opacity] duration-200"
              style={{ opacity: active && active !== p.key ? 0.35 : 1 }}
            />
          );
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <span className="max-w-full truncate font-heading text-lg font-bold tabular-nums leading-tight">{shown ? shown.valueText : totalText}</span>
        <span className="max-w-full truncate text-[11px] text-muted">{shown ? shown.label : totalLabel}</span>
      </div>
    </div>
  );
}

/**
 * Ek poora kitne hisson mein bata: donut (2px khaali jagah) + har hisse ki line (rang ka nishaan,
 * naam, aankda, %). items: [{ key, label, value, color }] - kram wahi jo diya (asli kram ho to wahi rakho).
 */
export function SplitBar({ title, subtitle, items, format, emptyText, action, children, totalText, totalLabel }) {
  const { locale } = useI18n();
  const id = useId();
  const [active, setActive] = useState(null);
  const parts = items.filter((i) => i.value > 0).map((i) => ({ ...i, valueText: format(i.value) }));
  const total = parts.reduce((s, i) => s + i.value, 0);
  const share = (v) => (total ? (v / total) * 100 : 0);
  const pctText = (v) => `${new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", { maximumFractionDigits: share(v) < 10 ? 1 : 0 }).format(share(v))}%`;

  return (
    <section className="h-full rounded-card border border-border bg-surface p-4 shadow-card sm:p-5" aria-labelledby={id}>
      <CardHead id={id} title={title} subtitle={subtitle} action={action} />
      {!total ? (
        <p className="py-8 text-center text-sm text-muted">{emptyText}</p>
      ) : (
        <>
          <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
            <Donut parts={parts} total={total} active={active} onActive={setActive} totalText={totalText ?? format(total)} totalLabel={totalLabel} />
          <ul className="w-full min-w-0 flex-1 space-y-1">
            {parts.map((p) => (
              <li
                tabIndex={0}
                onFocus={() => setActive(p.key)}
                onBlur={() => setActive(null)}
                key={p.key}
                onMouseEnter={() => setActive(p.key)}
                onMouseLeave={() => setActive(null)}
                className={`flex items-center gap-2.5 rounded-theme px-2 py-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 ${active === p.key ? "bg-surface-muted" : ""}`}
              >
                <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: p.color }} />
                <span className="min-w-0 flex-1 truncate">{p.label}</span>
                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums">{format(p.value)}</span>
                <span className="w-12 shrink-0 text-right font-mono text-xs tabular-nums text-muted">{pctText(p.value)}</span>
              </li>
            ))}
          </ul>
          </div>
        </>
      )}
      {children}
    </section>
  );
}

/** Anupaat (0-100%) ek seema ke saamne: naam, bada %, track (wahi rang ki halki patti), neeche chhoti baat */
export function Meter({ label, value, sub, warn }) {
  const v = value === null || value === undefined ? null : Math.max(0, Math.min(100, Number(value)));
  return (
    <div className="rounded-theme border border-border p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-xs font-semibold text-muted">{label}</span>
        <span className="font-heading text-xl font-bold tabular-nums">{v === null ? "–" : `${Number(v.toFixed(1))}%`}</span>
      </div>
      <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v ?? 0} className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted">
        <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${v ?? 0}%`, background: SERIES_COLOR }} />
      </div>
      {sub && <p className={`mt-1.5 truncate text-xs ${warn ? "text-danger" : "text-muted"}`}>{sub}</p>}
    </div>
  );
}
