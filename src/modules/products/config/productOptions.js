// Product ke options. Backend bhi yahi jaanchta hai
// (agriquick-backend/src/modules/products/config/product.options.js) - dono saath badlo.
export const UNITS = ["kg", "g", "l", "ml", "pcs", "packet", "bag", "bottle", "box"];
export const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28];
export const SORTS = ["newest", "oldest", "name_asc", "name_desc", "price_asc", "price_desc"];
export const LIMITS = { variants: 20, images: 6 };

// Photo kis haq se lagayi (backend mein license text ki tarah save). "other" = apna likho.
// Text English mein save hota hai (record), screen par label Hindi/English mein.
export const IMAGE_LICENSES = [
  { value: "own", text: "Own photo" },
  { value: "manufacturer", text: "Manufacturer provided (with permission)" },
  { value: "permission", text: "Used with written permission" },
  { value: "other", text: "" },
];

// Ek baar mein kitni photos line mein (zyada ho to agla batch)
export const BULK_PHOTO_LIMIT = 50;
