// Sab modules ke chhote UI helpers.

/** Naam ke pehle akshar (avatar ke liye) */
export const initials = (name, fallback) => {
  const source = (name || fallback || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
  return letters.toUpperCase();
};

/** Tareekh user ki bhasha mein (hi-IN / en-IN) */
export const formatDate = (value, locale, withTime = false) => {
  if (!value) return null;
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(new Date(value));
};

/** Rupaye: 12500.5 -> "₹12,500.50" (Indian grouping). null/undefined -> "-" */
export const formatMoney = (value, locale) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(value));
};

/** Maatra: 1250.5 -> "1,250.5" (3 decimal tak, Indian grouping) */
export const formatQty = (value, locale) =>
  new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", { maximumFractionDigits: 3 }).format(Number(value || 0));

/**
 * Backend error -> form fields ke messages { field: "Hindi/English message" }
 *   error.errors = { name: "NAME_INVALID" }  (validation)
 *   codeFields   = { EMAIL_TAKEN: "email" }   (ek field se juda business error)
 * Jo error kisi field ka nahi, wo `rest` mein (form ke upar dikhao).
 */
export const formErrors = (error, t, codeFields = {}) => {
  if (!error) return { fields: {}, rest: null };
  const fields = Object.fromEntries(
    Object.entries(error.errors || {}).map(([field, code]) => [field, t(`errors.${code}`, error.params || undefined)])
  );
  const field = codeFields[error.code];
  if (field && !fields[field]) fields[field] = t(`errors.${error.code}`, error.params || undefined);
  const handled = Object.keys(fields).length > 0;
  return { fields, rest: handled ? null : error };
};

/** Form mein "% OFF" ki jhalak (pakka hisaab backend: core/pricing.js). MRP mein tax shamil; neeche ki taraf gol */
export const offPercentOf = (mrp, price, { gstRate = 0, taxInclusive = true } = {}) => {
  const [m, p] = [mrp, price].map((v) => Number(String(v ?? "").replace(/,/g, "")));
  if (!(m > 0) || !(p > 0)) return 0;
  const pay = taxInclusive ? p : p * (1 + Number(gstRate || 0) / 100);
  return pay < m ? Math.floor(((m - pay) * 100) / m + 1e-9) : 0;
};
