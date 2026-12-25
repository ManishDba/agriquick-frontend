import { formatDate, formatMoney } from "@/lib/format";
import { THERMAL_PAPERS } from "../config/thermalPaper";

// Bill ka thermal roop (58 / 80 mm): poora HTML document. Rakam sab invoice se, yahan koi hisaab nahi.
// Sirf kaala rang: thermal printer halka rang dhundhla chhaapta hai.

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ENTITIES[c]);

const css = ({ printable, font }) => `
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff;color:#000}
body{width:${printable}mm;margin:0 auto;padding:2mm 0;font:${font}px/1.35 "Noto Sans","Noto Sans Devanagari","Nirmala UI",Arial,sans-serif;overflow-wrap:anywhere;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.c{text-align:center}.b{font-weight:700}.s{font-size:.88em}
h1{font-size:1.35em;line-height:1.25}
hr{border:0;border-top:1px dashed #000;margin:1.6mm 0}
.r{display:flex;justify-content:space-between;gap:2mm}.r>:last-child{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.i{margin-bottom:1.2mm;break-inside:avoid}
.t{font-size:1.3em;font-weight:700}
.x{border:2px solid #000;padding:1mm;margin:1.6mm 0;font-size:1.2em;font-weight:700;text-align:center}`;

/** invoice = GET /invoices/:id; t, locale = useI18n() */
export const thermalReceiptHtml = (invoice, { paper, t, locale }) => {
  const { seller, buyer, order, totals } = invoice;
  const money = (v) => formatMoney(v, locale);
  const row = (label, value, cls = "") => `<div class="r ${cls}"><span>${esc(label)}</span><span>${esc(value)}</span></div>`;
  const line = (text, cls = "") => (text ? `<p class="${cls}">${esc(text)}</p>` : "");

  const item = (i) => {
    const batches = (i.batches || [])
      .map((b) => `${t("invoices.doc.batch")} ${b.batchNumber}${b.expiryDate ? ` (${t("invoices.doc.exp", { date: formatDate(b.expiryDate, locale) })})` : ""}`)
      .join(", ");
    return `<div class="i">${line(`${i.lineNo}. ${i.productName}${i.variantName ? ` - ${i.variantName}` : ""}`, "b")}${row(`${i.quantity} × ${money(i.unitPrice)}`, money(i.grossAmount))}${line(
      `GST ${i.gstRate}%${i.taxInclusive ? ` (${t("invoices.doc.inclGst")})` : ""}`,
      "s"
    )}${line(batches, "s")}</div>`;
  };
  const tax = invoice.supplyType === "inter" ? row("IGST", money(totals.igstTotal), "s") : row("CGST", money(totals.cgstTotal), "s") + row("SGST", money(totals.sgstTotal), "s");
  const place = [seller.address, [seller.city, seller.state, seller.pincode].filter(Boolean).join(", ")].filter(Boolean).join(", ");

  return `<!DOCTYPE html><html lang="${locale === "hi" ? "hi" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(
    invoice.invoiceNumber.replace(/\//g, "-")
  )}</title><style>${css(THERMAL_PAPERS[paper])}</style></head><body>
<header class="c"><h1>${esc(seller.name)}</h1>${line(place, "s")}${line(seller.phone, "s")}${seller.gstNumber ? line(`GSTIN: ${seller.gstNumber}`, "b s") : ""}
${line(t(seller.gstNumber ? "invoices.doc.taxInvoice" : "invoices.doc.invoice"), "b")}</header>
${invoice.status === "CANCELLED" ? `<p class="x">${esc(t("invoices.status.CANCELLED"))}</p>` : ""}<hr>
${row(t("invoices.doc.number"), invoice.invoiceNumber)}
${row(t("invoices.doc.date"), formatDate(invoice.createdAt || invoice.invoiceDate, locale, Boolean(invoice.createdAt)))}
${row(t("invoices.doc.order"), order.orderNumber)}
${row(t("invoices.thermal.customer"), buyer?.name || "-")}${buyer?.phone ? row(t("invoices.thermal.mobile"), buyer.phone) : ""}
<hr>${invoice.items.map(item).join("")}<hr>
${row(t("invoices.doc.subtotal"), money(totals.subtotal))}
${totals.discountTotal > 0 ? row(t("invoices.doc.discount"), `- ${money(totals.discountTotal)}`) : ""}
${row(t("invoices.doc.taxableValue"), money(totals.taxableTotal), "s")}${tax}
${totals.deliveryCharge > 0 ? row(t("orders.totals.deliveryCharge"), money(totals.deliveryCharge)) : ""}
<hr>${row(t("invoices.doc.grandTotal"), money(totals.grandTotal), "t")}
${order.paymentStatus ? row(t("invoices.payment"), t(`orders.paymentStatus.${order.paymentStatus}`), "b") : ""}
<hr>${line(t("invoices.thermal.thanks"), "c")}</body></html>`;
};
