// GST number / GST portal ki copy ki hui jaankari padhna (kuch bahar nahi jaata: sab browser mein).
import { FIELD_RULES } from "./fieldRules";

// Yahan captcha grahak khud bharta hai; app portal se data khud nahi nikalta
export const GST_PORTAL_URL = "https://services.gst.gov.in/services/searchtp";

// GSTIN ke pehle 2 ank = rajya (naam modules/shops/config/indianStates.js jaise)
const STATES = {
  "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana", "07": "Delhi",
  "08": "Rajasthan", "09": "Uttar Pradesh", 10: "Bihar", 11: "Sikkim", 12: "Arunachal Pradesh", 13: "Nagaland", 14: "Manipur", 15: "Mizoram",
  16: "Tripura", 17: "Meghalaya", 18: "Assam", 19: "West Bengal", 20: "Jharkhand", 21: "Odisha", 22: "Chhattisgarh", 23: "Madhya Pradesh",
  24: "Gujarat", 25: "Dadra and Nagar Haveli and Daman and Diu", 26: "Dadra and Nagar Haveli and Daman and Diu", 27: "Maharashtra", 29: "Karnataka",
  30: "Goa", 31: "Lakshadweep", 32: "Kerala", 33: "Tamil Nadu", 34: "Puducherry", 35: "Andaman and Nicobar Islands", 36: "Telangana", 37: "Andhra Pradesh", 38: "Ladakh",
};

/** Sahi GSTIN -> rajya ka naam, warna "" */
export const stateOfGst = (gst) => (FIELD_RULES.gst.valid(gst) ? STATES[gst.slice(0, 2)] || "" : "");

// Portal ke page ke naam (label): ek ki value agle label tak
const LABELS = {
  legal: "Legal Name of Business",
  trade: "Trade Name",
  constitution: "Constitution of Business",
  status: "GSTIN\\s*/\\s*UIN\\s+Status",
  address: "Principal Place of Business",
  other: "(?:Effective )?Date of (?:registration|cancellation)|Taxpayer Type|Administrative Office|Other Office|Whether Aadhaar|Whether e-?KYC|Nature of |Dealing in |Additional Place|Search Result|Annual Aggregate|Gross Total|Percentage of Tax|HSN|Name of the Proprietor|Show Filing",
};
const LABEL_RE = new RegExp(Object.entries(LABELS).map(([k, re]) => `(?<${k}>${re})`).join("|"), "gi");
const clean = (v) => (v || "").replace(/^[\s:*?-]+/, "").replace(/\s+/g, " ").trim();
const blank = (v) => !v || /^(na|n\/a|-|not available)$/i.test(v);

/** Portal ke page se copy kiya text -> { gstNumber, name, owner, address, city, state, pincode, status } | null (naam na mile to) */
export const parseGstPortal = (text) => {
  const found = {};
  const marks = [...String(text || "").slice(0, 20000).matchAll(LABEL_RE)];
  marks.forEach((m, i) => {
    const key = Object.keys(m.groups).find((k) => m.groups[k]);
    const value = clean(text.slice(m.index + m[0].length, marks[i + 1]?.index));
    if (key !== "other" && !found[key]) found[key] = value;
  });
  const legal = blank(found.legal) ? "" : found.legal;
  const name = blank(found.trade) ? legal : found.trade;
  if (!name || name.length > 150) return null;

  const gstNumber = String(text).toUpperCase().match(/\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/)?.[0] || "";
  // Pata: "..., gaon, zila, Rajya, 411037" (PIN ke baad ka hissa nahi)
  const place = (found.address || "").slice(0, 600).match(/^(.*?[,\s])([1-9]\d{5})(?!\d)(?!.*\b[1-9]\d{5}\b)/);
  const parts = (place ? place[1] : "").split(",").map(clean).filter(Boolean);
  const known = Object.values(STATES).find((s) => s.toLowerCase() === parts.at(-1)?.toLowerCase());
  if (known) parts.pop();
  const city = known && parts.length > 1 ? parts.pop() : "";
  return {
    gstNumber,
    name,
    owner: /proprietor/i.test(found.constitution || "") ? legal : "", // akele malik ki dukaan: kanooni naam = malik
    address: parts.join(", ").slice(0, 255),
    city: city.slice(0, 100),
    state: known || stateOfGst(gstNumber),
    pincode: place?.[2] || "",
    status: found.status || "",
  };
};
