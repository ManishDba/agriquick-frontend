// Order ke options. Backend bhi yahi rakhta hai
// (agriquick-backend/src/modules/orders/config/order.options.js) - dono saath badlo.
export const ORDER_STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
export const FULFILLMENT_TYPES = ["pickup", "delivery"];
export const PAYMENT_METHODS = ["cod", "online"];

export const STATUS_TONE = {
  PENDING: "warning",
  CONFIRMED: "info",
  PROCESSING: "info",
  READY: "info",
  OUT_FOR_DELIVERY: "info",
  DELIVERED: "success",
  CANCELLED: "neutral",
};
export const PAYMENT_TONE = { PENDING: "warning", PARTIALLY_PAID: "info", PAID: "success", FAILED: "danger", REFUNDED: "neutral" };

// Tracking ke kadam (pickup mein "nikla" nahi)
export const TRACK_STEPS = {
  pickup: ["PENDING", "CONFIRMED", "PROCESSING", "READY", "DELIVERED"],
  delivery: ["PENDING", "CONFIRMED", "PROCESSING", "READY", "OUT_FOR_DELIVERY", "DELIVERED"],
};

/** Status ka naam: pickup mein READY/DELIVERED ke apne shabd ("Ready for pickup", "Picked up") */
export const statusKey = (status, fulfillment) =>
  fulfillment === "pickup" && (status === "READY" || status === "DELIVERED") ? `orders.statusPickup.${status}` : `orders.status.${status}`;
