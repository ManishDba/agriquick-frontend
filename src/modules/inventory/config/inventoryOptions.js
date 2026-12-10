// Stock badlaav ke prakaar aur wajah. Backend bhi yahi jaanchta hai
// (agriquick-backend/src/modules/inventory/config/inventory.options.js) - dono saath badlo.
export const MOVEMENT_REASONS = {
  add: ["purchase", "opening", "customer_return", "transfer_in", "correction", "other"],
  remove: ["sale", "damaged", "expired", "supplier_return", "transfer_out", "correction", "other"],
  set: ["stock_count", "correction"],
};
export const MOVEMENT_TYPES = Object.keys(MOVEMENT_REASONS);
export const ALL_REASONS = [...new Set(Object.values(MOVEMENT_REASONS).flat())];
export const STOCK_STATUSES = ["in_stock", "low", "out"];
export const STOCK_SORTS = ["name_asc", "available_asc", "available_desc"];