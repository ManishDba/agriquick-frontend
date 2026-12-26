// Email, mobile, GST... ke niyam ek jagah: <TextField rule="phone" /> (components/ui/Field.js) aur login card.
// Backend bhi yahi jaanchta hai (src/core/fields.js, validation.js) - dono saath badlo. Wahan ki jaanch hi aakhri hai.
//   clean: likhte waqt galat akshar hatao | valid: poora sahi? | code: errors.<code> | full: itne akshar hote hi jaancho
const alnum = (max) => (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, max);
const digits = (max) => (v) => v.replace(/\D/g, "").slice(0, max);

/** Bharat: 10 ank, 6-9 se shuru (shuru mein 0 / 91 / +91 chalega). Doosra desh: + ke saath 8-15 ank */
export const isPhone = (raw) => {
  if (!/\d$/.test(raw)) return false;
  const v = raw.replace(/[\s-]/g, "");
  if (v.startsWith("+") && !v.startsWith("+91")) return /^\+[1-9]\d{7,14}$/.test(v);
  return /^(\+91|0*91|0+)?[6-9]\d{9}$/.test(v);
};

export const FIELD_RULES = {
  phone: {
    clean: (v) => v.replace(/[^\d+\s-]/g, "").replace(/(?!^)\+/g, "").slice(0, 20),
    valid: isPhone,
    code: "PHONE_INVALID",
    input: { type: "tel", inputMode: "tel" },
  },
  email: { valid: (v) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), code: "EMAIL_INVALID", input: { type: "email", inputMode: "email", maxLength: 254 } },
  gst: { clean: alnum(15), valid: (v) => /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v), code: "GST_INVALID", full: 15, input: { autoCapitalize: "characters" } },
  pincode: { clean: digits(6), valid: (v) => /^[1-9][0-9]{5}$/.test(v), code: "PINCODE_INVALID", full: 6, input: { inputMode: "numeric" } },
  upi: { clean: (v) => v.replace(/\s/g, "").slice(0, 100), valid: (v) => /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(v), code: "UPI_ID_INVALID", input: { inputMode: "email", autoCapitalize: "none" } },
  ifsc: { clean: alnum(11), valid: (v) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v), code: "IFSC_INVALID", full: 11, input: { autoCapitalize: "characters" } },
  account: { clean: digits(20), valid: (v) => /^\d{6,20}$/.test(v), code: "ACCOUNT_NUMBER_INVALID", input: { inputMode: "numeric" } },
  vehicle: { clean: (v) => v.toUpperCase().replace(/[^A-Z0-9\s-]/g, "").slice(0, 20), valid: (v) => /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}$/.test(v.replace(/[\s-]/g, "")), code: "VEHICLE_NUMBER_INVALID", input: { autoCapitalize: "characters" } },
  license: { clean: (v) => v.toUpperCase().replace(/[^A-Z0-9\s-]/g, "").slice(0, 20), valid: (v) => /^[A-Z0-9-]{5,20}$/.test(v.replace(/\s/g, "")), code: "LICENSE_INVALID", input: { autoCapitalize: "characters" } },
};

/** Khaali = theek (zaroori hai ya nahi, wo form / backend dekhta hai) -> galti ka code ya null */
export const fieldProblem = (rule, value) => {
  const text = String(value ?? "").trim();
  return text && !FIELD_RULES[rule].valid(text) ? FIELD_RULES[rule].code : null;
};
