// Stock badlaav ke prakaar aur wajah. Backend bhi yahi jaanchta hai
// (agriquick-backend/src/modules/inventory/config/inventory.options.js) - dono saath badlo.
export const MOVEMENT_REASONS = {
  add: ["purchase", "opening", "customer_return", "transfer_in", "correction", "other"],
  remove: ["sale", "damaged", "expired", "supplier_return", "transfer_out", "correction", "other"],
  set: ["stock_count", "correction"],
};
export const MOVEMENT_TYPES = Object.keys(MOVEMENT_REASONS);
// Sirf system wale (haath se nahi chune jaate), history filter mein dikhte hain
export const SYSTEM_REASONS = ["delivery_failed"];
export const ALL_REASONS = [...new Set([...Object.values(MOVEMENT_REASONS).flat(), ...SYSTEM_REASONS])];
export const STOCK_STATUSES = ["in_stock", "low", "out"];
export const STOCK_SORTS = ["name_asc", "available_asc", "available_desc"];