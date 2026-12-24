"use client";

import { Icon, controlClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { keyOf } from "../hooks/usePosCart";

/** Bill ki lines: ginti (− / + 44px), batch, daam (backend ke quote se), aur jo galat hai wo usi line par */
export default function CartLines({ items, quote, store }) {
  const { t, locale } = useI18n();
  const money = (v) => formatMoney(v, locale);
  return (
    <ul className="divide-y divide-border">
      {items.map((item, index) => {
        const key = keyOf(item);
        const lines = quote ? quote.lines.filter((l) => l.index === index) : [];
        const issue = quote?.issues.find((x) => x.index === index);
        const batches = lines.flatMap((l) => l.batches);
        return (
          <li key={key} className={`space-y-2 px-4 py-3 ${issue ? "bg-danger-container/40" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold leading-snug">{item.name}</p>
                <p className="text-xs text-muted">
                  {item.pack}
                  {/* Alag daam wale batch: dono daam dikhao */}
                  {lines.map((l) => (
                    <span key={l.unitPrice} className="font-mono">
                      {" "}
                      · {l.quantity} × {money(l.unitPrice)}
                    </span>
                  ))}
                </p>
              </div>
              <span className="shrink-0 font-mono font-bold tabular-nums">{lines.length ? money(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)) : "-"}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex shrink-0 items-center rounded-xl border border-border">
                <Step icon="minus" label={t("pos.less", { name: item.name })} onClick={() => store.setQuantity(key, item.quantity - 1)} />
                <input
                  aria-label={t("pos.quantityOf", { name: item.name })}
                  inputMode="numeric"
                  value={item.quantity}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    const n = e.target.value.replace(/\D/g, "");
                    if (Number(n) > 0) store.setQuantity(key, n); // khaali / 0 par line na hate; hatane ka button alag
                  }}
                  className="h-11 w-12 bg-transparent text-center font-mono text-base font-bold tabular-nums outline-none focus:bg-surface-tint"
                />
                <Step icon="plus" label={t("pos.moreOf", { name: item.name })} onClick={() => store.setQuantity(key, item.quantity + 1)} />
              </div>
              {item.batches.length > 0 && (
                <select aria-label={t("pos.batchOf", { name: item.name })} value={item.batchId ?? ""} onChange={(e) => store.setBatch(key, e.target.value ? Number(e.target.value) : null)} className={`${controlClass} min-w-0 flex-1 border-border`}>
                  <option value="">{t("pos.batchAuto")}</option>
                  {item.batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {[b.batchNumber, b.expiryDate && t("pos.exp", { date: formatDate(b.expiryDate, locale) }), t("pos.left", { value: formatQty(b.quantity, locale) }), money(b.price)].filter(Boolean).join(" · ")}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => store.setQuantity(key, 0)}
                aria-label={t("pos.remove", { name: item.name })}
                className="ml-auto flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-xl text-muted hover:bg-surface-muted hover:text-danger"
              >
                <Icon name="trash" />
              </button>
            </div>
            {!item.batchId && batches.length > 0 && (
              <p className="text-xs text-muted">
                {batches.map((b) => `${t("pos.batch")} ${b.batchNumber}${b.expiryDate ? ` (${t("pos.exp", { date: formatDate(b.expiryDate, locale) })})` : ""} × ${b.quantity}`).join(", ")}
              </p>
            )}
            {issue && (
              <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-danger">
                <Icon name="alert" size={16} />
                {t(`errors.${issue.code}`, issue.params)}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Step({ icon, label, onClick }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-xl text-primary hover:bg-surface-tint active:scale-95">
      <Icon name={icon} />
    </button>
  );
}
