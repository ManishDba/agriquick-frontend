"use client";

import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";

const addressText = (a) => [a?.address, a?.landmark, [a?.city, a?.state, a?.pincode].filter(Boolean).join(", ")].filter(Boolean);

/**
 * Invoice screen par (PDF jaisa hi): shop + GSTIN, invoice/order ki jaankari, bill/ship pata,
 * lines (badi screen: table, mobile: cards), CGST/SGST ya IGST, totals, rakam shabdon mein.
 */
export default function InvoiceDocument({ invoice }) {
  const { t, locale } = useI18n();
  const money = (v) => formatMoney(v, locale);
  const inter = invoice.supplyType === "inter";
  const { seller, buyer, shippingAddress: ship, totals } = invoice;

  return (
    <article className="relative overflow-hidden rounded-card border border-border bg-surface shadow-card">
      {invoice.status === "CANCELLED" && (
        <p aria-hidden className="pointer-events-none absolute inset-0 flex -rotate-12 items-center justify-center font-heading text-6xl font-bold text-danger/15 sm:text-8xl">
          {t("invoices.status.CANCELLED")}
        </p>
      )}

      <header className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-heading text-xl font-bold">{seller.name}</h2>
          {addressText(seller).map((line) => (
            <p key={line} className="text-sm text-muted">
              {line}
            </p>
          ))}
          {seller.phone && <p className="font-mono text-xs text-muted">{seller.phone}</p>}
          <p className="mt-1 text-sm font-semibold">
            GSTIN: <span className="font-mono">{seller.gstNumber || t("invoices.doc.noGstin")}</span>
          </p>
        </div>
        <dl className="grid shrink-0 grid-cols-[auto_auto] gap-x-4 gap-y-1 text-sm sm:text-right">
          <dt className="col-span-2 mb-1 font-heading text-lg font-bold uppercase tracking-wide">{t(seller.gstNumber ? "invoices.doc.taxInvoice" : "invoices.doc.invoice")}</dt>
          <dt className="text-muted">{t("invoices.doc.number")}</dt>
          <dd className="font-mono font-semibold">{invoice.invoiceNumber}</dd>
          <dt className="text-muted">{t("invoices.doc.date")}</dt>
          <dd>{formatDate(invoice.invoiceDate, locale)}</dd>
          <dt className="text-muted">{t("invoices.doc.order")}</dt>
          <dd className="font-mono">#{invoice.order.orderNumber}</dd>
          <dt className="text-muted">{t("invoices.doc.placeOfSupply")}</dt>
          <dd>{invoice.placeOfSupply || "-"}</dd>
          <dt className="text-muted">{t("invoices.doc.supply")}</dt>
          <dd>{t(`invoices.supply.${invoice.supplyType}`)}</dd>
        </dl>
      </header>

      <section className="grid grid-cols-1 gap-4 border-b border-border p-5 sm:grid-cols-2">
        <Party title={t("invoices.doc.billTo")} lines={[buyer.name, ...addressText(buyer), buyer.phone, buyer.email]} />
        {ship ? (
          <Party title={t("invoices.doc.shipTo")} lines={[ship.name, ...addressText(ship), ship.phone]} />
        ) : (
          <Party title={t("invoices.doc.delivery")} lines={[t("invoices.doc.pickupAtShop"), seller.name]} />
        )}
      </section>

      {/* Mobile: har line ek card */}
      <ul className="divide-y divide-border md:hidden">
        {invoice.items.map((i) => (
          <li key={i.lineNo} className="space-y-1 p-4 text-sm">
            <div className="flex justify-between gap-3">
              <p className="font-semibold">
                {i.lineNo}. {i.productName}
              </p>
              <p className="font-mono font-semibold tabular-nums">{money(i.lineTotal)}</p>
            </div>
            <p className="text-xs text-muted">
              {i.variantName}
              {i.sku && <span className="font-mono"> · {i.sku}</span>}
            </p>
            {i.batches?.length > 0 && (
              <p className="text-xs text-muted">
                {i.batches.map((b) => `${t("invoices.doc.batch")} ${b.batchNumber}${b.expiryDate ? ` (${t("invoices.doc.exp", { date: formatDate(b.expiryDate, locale) })})` : ""}`).join(", ")}
              </p>
            )}
            <p className="text-xs">
              {i.quantity} × {money(i.unitPrice)}
              {i.taxInclusive && ` (${t("invoices.doc.inclGst")})`}
              {i.discount > 0 && ` · ${t("invoices.doc.disc")} ${money(i.discount)}`}
            </p>
            <p className="text-xs text-muted">
              {t("invoices.doc.taxable")} {money(i.taxableAmount)} ·{" "}
              {inter ? `IGST ${i.gstRate}% ${money(i.igstAmount)}` : `CGST ${i.gstRate / 2}% ${money(i.cgstAmount)} · SGST ${i.gstRate / 2}% ${money(i.sgstAmount)}`}
            </p>
          </li>
        ))}
      </ul>

      {/* Badi screen: table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2 text-left">#</th>
              <th className="px-3 py-2 text-left">{t("invoices.doc.item")}</th>
              <th className="px-3 py-2 text-right">{t("invoices.doc.qty")}</th>
              <th className="px-3 py-2 text-right">{t("invoices.doc.rate")}</th>
              <th className="px-3 py-2 text-right">{t("invoices.doc.disc")}</th>
              <th className="px-3 py-2 text-right">{t("invoices.doc.taxable")}</th>
              {inter ? <th className="px-3 py-2 text-right">IGST</th> : (
                <>
                  <th className="px-3 py-2 text-right">CGST</th>
                  <th className="px-3 py-2 text-right">SGST</th>
                </>
              )}
              <th className="px-3 py-2 text-right">{t("invoices.doc.total")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {invoice.items.map((i) => (
              <tr key={i.lineNo} className="align-top">
                <td className="px-3 py-2 text-muted">{i.lineNo}</td>
                <td className="px-3 py-2">
                  <p className="font-semibold">{i.productName}</p>
                  <p className="text-xs text-muted">
                    {i.variantName}
                    {i.sku && <span className="font-mono"> · {i.sku}</span>}
                  </p>
                  {i.batches?.length > 0 && (
                    <p className="text-xs text-muted">
                      {i.batches.map((b) => `${t("invoices.doc.batch")} ${b.batchNumber}${b.expiryDate ? ` (${t("invoices.doc.exp", { date: formatDate(b.expiryDate, locale) })})` : ""}`).join(", ")}
                    </p>
                  )}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{i.quantity}</td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  {money(i.unitPrice)}
                  {i.taxInclusive && <span className="block text-[11px] text-muted">{t("invoices.doc.inclGst")}</span>}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">{i.discount > 0 ? money(i.discount) : "-"}</td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">{money(i.taxableAmount)}</td>
                {inter ? (
                  <TaxCell amount={money(i.igstAmount)} rate={i.gstRate} />
                ) : (
                  <>
                    <TaxCell amount={money(i.cgstAmount)} rate={i.gstRate / 2} />
                    <TaxCell amount={money(i.sgstAmount)} rate={i.gstRate / 2} />
                  </>
                )}
                <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">{money(i.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <footer className="flex flex-col-reverse gap-5 border-t border-border p-5 md:flex-row md:justify-between">
        <div className="max-w-md space-y-3 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("invoices.doc.inWords")}</p>
            <p>{invoice.amountInWords}</p>
          </div>
          {invoice.items.some((i) => i.taxInclusive) && <p className="text-xs text-muted">{t("invoices.doc.inclNote")}</p>}
        </div>
        <dl className="w-full space-y-1.5 text-sm md:w-72">
          <Row label={t("invoices.doc.subtotal")} value={money(totals.subtotal)} />
          {totals.discountTotal > 0 && <Row label={t("invoices.doc.discount")} value={`− ${money(totals.discountTotal)}`} />}
          <Row label={t("invoices.doc.taxableValue")} value={money(totals.taxableTotal)} />
          {inter ? (
            <Row label="IGST" value={money(totals.igstTotal)} />
          ) : (
            <>
              <Row label="CGST" value={money(totals.cgstTotal)} />
              <Row label="SGST" value={money(totals.sgstTotal)} />
            </>
          )}
          <Row
            label={t(invoice.fulfillment === "delivery" ? "orders.totals.deliveryCharge" : "orders.totals.pickupCharge")}
            value={totals.deliveryCharge > 0 ? money(totals.deliveryCharge) : t("orders.totals.free")}
          />
          <div className="flex items-center justify-between border-t border-border pt-2">
            <dt className="font-semibold">{t("invoices.doc.grandTotal")}</dt>
            <dd className="font-heading text-xl font-bold tabular-nums">{money(totals.grandTotal)}</dd>
          </div>
        </dl>
      </footer>
    </article>
  );
}

function Party({ title, lines }) {
  return (
    <div className="text-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</p>
      {lines.filter(Boolean).map((line, i) => (
        <p key={`${i}-${line}`} className={i === 0 ? "font-semibold" : "text-muted"}>
          {line}
        </p>
      ))}
    </div>
  );
}

function TaxCell({ amount, rate }) {
  return (
    <td className="px-3 py-2 text-right font-mono tabular-nums">
      {amount}
      <span className="block text-[11px] text-muted">@{rate}%</span>
    </td>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-mono tabular-nums">{value}</dd>
    </div>
  );
}
