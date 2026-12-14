// Delivery partner ke options. Backend bhi yahi rakhta hai
// (agriquick-backend/src/modules/delivery/config/delivery.options.js) - dono saath badlo.
export const AVAILABILITY = ["AVAILABLE", "BUSY", "OFFLINE"];
export const VERIFICATION = ["PENDING", "VERIFIED", "REJECTED"];
export const VEHICLE_TYPES = ["bicycle", "bike", "scooter", "auto", "tempo", "pickup", "tractor", "other"];
export const ACCOUNT_STATUSES = ["active", "inactive", "blocked"];
export const ASSIGNABLE_STATUSES = ["CONFIRMED", "PROCESSING", "READY"];

export const AVAILABILITY_TONE = { AVAILABLE: "success", BUSY: "warning", OFFLINE: "neutral" };
export const VERIFICATION_TONE = { PENDING: "warning", VERIFIED: "success", REJECTED: "danger" };
export const ASSIGNMENT_STATUSES = ["PENDING", "ACCEPTED", "REJECTED", "CANCELLED", "COMPLETED", "FAILED"];
export const ASSIGNMENT_TONE = { PENDING: "warning", ACCEPTED: "info", REJECTED: "danger", CANCELLED: "neutral", COMPLETED: "success", FAILED: "danger" };
export const ACCOUNT_TONE = { active: "success", inactive: "neutral", blocked: "danger" };

// Tracking (backend delivery.options.js ke saath)
export const DELIVERY_STATUSES = ["ASSIGNED", "ACCEPTED", "PICKED_UP", "IN_TRANSIT", "ARRIVING", "DELIVERED", "FAILED"];
// Partner ka agla kadam (FAILED alag button se)
export const NEXT_STEPS = { ACCEPTED: ["PICKED_UP"], PICKED_UP: ["IN_TRANSIT", "ARRIVING", "DELIVERED"], IN_TRANSIT: ["ARRIVING", "DELIVERED"], ARRIVING: ["DELIVERED"] };
export const CAN_FAIL = ["PICKED_UP", "IN_TRANSIT", "ARRIVING"];
export const FAILURE_REASONS = ["CUSTOMER_UNAVAILABLE", "WRONG_ADDRESS", "REFUSED", "PAYMENT_ISSUE", "VEHICLE_BREAKDOWN", "WEATHER", "OTHER"];
export const DELIVERY_STATUS_ICON = { ASSIGNED: "send", ACCEPTED: "badgeCheck", PICKED_UP: "package", IN_TRANSIT: "truck", ARRIVING: "navigation", DELIVERED: "received", FAILED: "alert" };
export const DELIVERY_STATUS_TONE = { ASSIGNED: "warning", ACCEPTED: "info", PICKED_UP: "info", IN_TRANSIT: "info", ARRIVING: "warning", DELIVERED: "success", FAILED: "danger" };
// Customer ko dikhne wali seedhi (ASSIGNED / FAILED alag)
export const TRACK_STEPS = ["ACCEPTED", "PICKED_UP", "IN_TRANSIT", "ARRIVING", "DELIVERED"];
// GPS ping kitni der mein (backend 10 sec se jaldi wale chhod deta hai)
export const LOCATION_PING_MS = 15_000;

// Delivery proof (backend delivery.options.js ke saath)
export const RECEIVER_RELATIONS = ["SELF", "FAMILY", "NEIGHBOUR", "WORKER", "GUARD", "OTHER"];
export const MAX_PROOF_PHOTOS = 3;
export const ON_THE_WAY_STATUSES = ["PICKED_UP", "IN_TRANSIT", "ARRIVING"]; // proof / confirm sirf inme
