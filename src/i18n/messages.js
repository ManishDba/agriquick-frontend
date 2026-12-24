import { LOCALE_CODES } from "./config";
import common from "./common.messages";
import auth from "@/modules/auth/i18n";
import health from "@/modules/health/i18n";
import access from "@/modules/access/i18n";
import shops from "@/modules/shops/i18n";
import theme from "@/modules/theme/i18n";
import categories from "@/modules/categories/i18n";
import brands from "@/modules/brands/i18n";
import suppliers from "@/modules/suppliers/i18n";
import products from "@/modules/products/i18n";
import inventory from "@/modules/inventory/i18n";
import purchases from "@/modules/purchases/i18n";
import cart from "@/modules/cart/i18n";
import orders from "@/modules/orders/i18n";
import invoices from "@/modules/invoices/i18n";
import payments from "@/modules/payments/i18n";
import pos from "@/modules/pos/i18n";
import returns from "@/modules/returns/i18n";
import khata from "@/modules/khata/i18n";
import collections from "@/modules/collections/i18n";
import delivery from "@/modules/delivery/i18n";
import notifications from "@/modules/notifications/i18n";
import reviews from "@/modules/reviews/i18n";
import reports from "@/modules/reports/i18n";
import dashboard from "@/modules/dashboard/i18n";
import settings from "@/modules/settings/i18n";
import audit from "@/modules/audit/i18n";
import admin from "@/modules/admin/i18n";
import offers from "@/modules/offers/i18n";
import complaints from "@/modules/complaints/i18n";
import account from "@/modules/account/i18n";
import customers from "@/modules/customers/i18n";
import storefront from "@/modules/storefront/i18n";

// i18n registry: har module apni dictionary { en: {...}, hi: {...} } deta hai.
// Naya module = yahan ek line. Saari dictionaries ek mein mil jaati hain;
// "errors" har module se jud kar ek jagah aate hain (backend error codes).
const sources = [common, auth, health, access, shops, theme, categories, brands, suppliers, products, inventory, purchases, cart, orders, invoices, payments, pos, returns, khata, collections, delivery, notifications, reviews, reports, dashboard, settings, audit, admin, offers, complaints, account, customers, storefront];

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
