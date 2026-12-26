// Configurable: frontend features .env.local se band/chalu karo
//   NEXT_PUBLIC_FEATURE_PRODUCTS=false  -> products UI band
//
// Note: Next.js mein NEXT_PUBLIC_ variable poore naam se likhna zaroori hai
// (process.env[naam] jaisa dynamic tarika browser mein kaam nahi karta).
// Naya module aaye to yahan ek line jodo.

const flag = (value) => value === undefined || value.toLowerCase() === "true";

export const features = {
  health: true, // hamesha chalu
  auth: true, // login hamesha chalu
  shops: true, // multi-shop ki neev, hamesha chalu
  access: flag(process.env.NEXT_PUBLIC_FEATURE_ACCESS), // users, roles, permissions
  theme: flag(process.env.NEXT_PUBLIC_FEATURE_THEME), // admin ki theme (band: default theme)
  categories: flag(process.env.NEXT_PUBLIC_FEATURE_CATEGORIES), // nested categories
  brands: flag(process.env.NEXT_PUBLIC_FEATURE_BRANDS), // global + shop brands
  suppliers: flag(process.env.NEXT_PUBLIC_FEATURE_SUPPLIERS), // shop ke suppliers + khata
  products: flag(process.env.NEXT_PUBLIC_FEATURE_PRODUCTS), // global catalog + shop products
  inventory: flag(process.env.NEXT_PUBLIC_FEATURE_INVENTORY), // shop-wise stock
  purchases: flag(process.env.NEXT_PUBLIC_FEATURE_PURCHASES), // purchase orders + maal aana
  cart: flag(process.env.NEXT_PUBLIC_FEATURE_CART), // customer ki cart + wishlist
  orders: flag(process.env.NEXT_PUBLIC_FEATURE_ORDERS), // cart se order, status, tracking
  invoices: flag(process.env.NEXT_PUBLIC_FEATURE_INVOICES), // GST bill + PDF
  payments: flag(process.env.NEXT_PUBLIC_FEATURE_PAYMENTS), // payments, refund, online gateway, receipt
  pos: flag(process.env.NEXT_PUBLIC_FEATURE_POS), // counter billing (barcode scan)
  returns: flag(process.env.NEXT_PUBLIC_FEATURE_RETURNS), // maal wapsi: grahak se + supplier ko
  khata: flag(process.env.NEXT_PUBLIC_FEATURE_KHATA), // customer khata / udhar
  collections: flag(process.env.NEXT_PUBLIC_FEATURE_COLLECTIONS), // payment history + due reminders
  delivery: flag(process.env.NEXT_PUBLIC_FEATURE_DELIVERY), // delivery partners + order assign
  notifications: true, // suchnayein (bell, center, pasand) hamesha chalu
  reviews: flag(process.env.NEXT_PUBLIC_FEATURE_REVIEWS), // customer reviews + ratings
  reports: flag(process.env.NEXT_PUBLIC_FEATURE_REPORTS), // reports & analytics
  expenses: flag(process.env.NEXT_PUBLIC_FEATURE_EXPENSES), // shop ke kharche ka register
  dashboard: flag(process.env.NEXT_PUBLIC_FEATURE_DASHBOARD), // role-wise dashboard widgets
  audit: flag(process.env.NEXT_PUBLIC_FEATURE_AUDIT), // activity / audit logs
  offers: flag(process.env.NEXT_PUBLIC_FEATURE_OFFERS), // offers / promotions
  complaints: flag(process.env.NEXT_PUBLIC_FEATURE_COMPLAINTS), // customer complaints / support
  platform: true, // super admin panel
};

// Server (super admin ka runtime switch): /api/modules mein jo nahi, wo band (env chalu ho tab bhi).
// "auth" frontend ka naam hai (backend: authentication) - hamesha chalu.
let serverOff = new Set();
let hiddenForCustomer = new Set(); // shop ne grahak ke app mein chhupaya (staff ke liye hamesha khaali)
export const applyServerModules = (enabledOnServer, hidden = []) => {
  hiddenForCustomer = new Set(hidden);
  const on = new Set(enabledOnServer || []);
  serverOff = new Set(Object.keys(features).filter((k) => k !== "auth" && k !== "health" && !on.has(k)));
};

export const isFeatureEnabled = (name) => features[name] === true && !serverOff.has(name);

/** Grahak ko ye cheez dikhani hai? (jaise "wishlist"; keys backend ke CUSTOMER_FEATURES) */
export const isVisible = (key) => !hiddenForCustomer.has(key);

export { flag };
