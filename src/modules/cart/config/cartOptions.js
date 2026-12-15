// Cart / wishlist ki seemayein. Backend bhi yahi rakhta hai
// (agriquick-backend/src/modules/cart/config/cart.options.js) - dono saath badlo.
export const LIMITS = { items: 30, quantity: 999, wishlist: 100 };

export const CATALOG_SORTS = ["popular", "name_asc", "price_asc", "price_desc", "newest"];

// Cart line ki dikkat -> badge ka rang
export const ISSUE_TONE = { low_stock: "warning", out_of_stock: "danger", unavailable: "neutral" };
