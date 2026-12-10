import { LOCALE_CODES } from "./config";
import common from "./common.messages";
import auth from "@/modules/auth/i18n";
import health from "@/modules/health/i18n";
import access from "@/modules/access/i18n";
import shops from "@/modules/shops/i18n";
import theme from "@/modules/theme/i18n";
import categories from "@/modules/categories/i18n";

// i18n registry: har module apni dictionary { en: {...}, hi: {...} } deta hai.
// Naya module = yahan ek line. Saari dictionaries ek mein mil jaati hain;
// "errors" har module se jud kar ek jagah aate hain (backend error codes).
const sources = [common, auth, health, access, shops, theme, categories];

const deepMerge = (target, source) => {
  for (const [key, value] of Object.entries(source || {})) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      target[key] = deepMerge(target[key] || {}, value);
    } else {
      target[key] = value;
    }
  }
  return target;
};

export const messages = Object.fromEntries(
  LOCALE_CODES.map((locale) => [locale, sources.reduce((acc, src) => deepMerge(acc, src[locale]), {})])
);
