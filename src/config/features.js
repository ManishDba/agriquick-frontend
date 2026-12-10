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
  // products: flag(process.env.NEXT_PUBLIC_FEATURE_PRODUCTS),
  // orders: flag(process.env.NEXT_PUBLIC_FEATURE_ORDERS),
  // payments: flag(process.env.NEXT_PUBLIC_FEATURE_PAYMENTS),
};

export const isFeatureEnabled = (name) => features[name] === true;

export { flag };
