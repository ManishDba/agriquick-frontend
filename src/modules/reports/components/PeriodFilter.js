"use client";

import { controlClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { GROUP_BY, PRESETS } from "../config/reportOptions";

// Tareekh ka filter (reports + dashboard): preset (7 / 30 din, mahina, saal) ya apni tareekhein + group (din / hafta...).
// value = { preset, from, to, groupBy | null }   groupBy null = range se apne aap

export const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const shift = (iso, days) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
export const rangeFor = (preset) => {
  const today = todayIst();
  if (preset === "7d") return { from: shift(today, -6), to: today };
  if (preset === "thisMonth") return { from: `${today.slice(0, 7)}-01`, to: today };
  if (preset === "lastMonth") {
    const end = shift(`${today.slice(0, 7)}-01`, -1);
    return { from: `${end.slice(0, 7)}-01`, to: end };
  }
  if (preset === "thisYear") return { from: `${today.slice(0, 4)}-01-01`, to: today };
  return { from: shift(today, -29), to: today };
};
export const autoGroup = ({ from, to }) => {
  const days = (new Date(to) - new Date(from)) / 86_400_000;
  return days > 400 ? "year" : days > 92 ? "month" : days > 31 ? "week" : "day";
};
export const initialPeriod = (preset = "30d") => ({ preset, ...rangeFor(preset), groupBy: null });
/** API params: { from, to, groupBy } */
export const periodParams = (p) => ({ from: p.from, to: p.to, groupBy: p.groupBy || autoGroup(p) });
export const periodInvalid = (p) => !p.from || !p.to || p.from > p.to;

export default function PeriodFilter({ value, onChange, showGroup = true }) {
  const { t } = useI18n();
  const choose = (preset) => onChange({ ...value, preset, ...(preset === "custom" ? {} : rangeFor(preset)) });
  return (
    <>
      {/* Parent phone par 2 column grid (period + group ek line mein), lg par flex */}
      <label className={`aq-field ${showGroup ? "" : "col-span-2"}`}>
        <span className="aq-field-label">{t("reports.filters.period")}</span>
        <select value={value.preset} onChange={(e) => choose(e.target.value)} className={`${controlClass} border-border lg:w-44`}>
          {PRESETS.map((p) => (
            <option key={p} value={p}>
              {t(`reports.preset.${p}`)}
            </option>
          ))}
        </select>
      </label>
      {value.preset === "custom" && (
        <div className="col-span-2 grid grid-cols-2 gap-2">
          {["from", "to"].map((k) => (
            <label key={k} className="aq-field">
              <span className="aq-field-label">{t(`reports.filters.${k}`)}</span>
              <input type="date" value={value[k]} max={todayIst()} onChange={(e) => onChange({ ...value, [k]: e.target.value })} className={`${controlClass} border-border`} />
            </label>
          ))}
        </div>
      )}
      {showGroup && (
        <label className="aq-field">
          <span className="aq-field-label">{t("reports.filters.groupBy")}</span>
          <select value={value.groupBy || ""} onChange={(e) => onChange({ ...value, groupBy: e.target.value || null })} className={`${controlClass} border-border lg:w-36`}>
            <option value="">{t("reports.groupBy.auto", { group: t(`reports.groupBy.${autoGroup(value)}`) })}</option>
            {GROUP_BY.map((g) => (
              <option key={g} value={g}>
                {t(`reports.groupBy.${g}`)}
              </option>
            ))}
          </select>
        </label>
      )}
      {periodInvalid(value) && <p className="col-span-2 text-xs font-semibold text-danger">{t("errors.RANGE_INVALID")}</p>}
    </>
  );
}
