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
