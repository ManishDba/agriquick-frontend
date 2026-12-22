// Delivery partners (shop admin / platform: delivery.manage) + "Meri deliveries" (partner: delivery.update,
// shop admin ko nahi - uske paas bhi delivery.update hai, isliye unlessPermission).
export const deliveryNavigation = [
  { href: "/dashboard/assignments", labelKey: "delivery.nav.assignments", icon: "send", permission: "delivery.assign" },
  { href: "/dashboard/delivery-partners", labelKey: "delivery.nav.partners", icon: "truck", permission: "delivery.manage" },
  { href: "/dashboard/deliveries", labelKey: "delivery.nav.mine", icon: "package", permission: "delivery.update", unlessPermission: "delivery.manage", exceptPaths: ["/dashboard/deliveries/history"] },
  { href: "/dashboard/deliveries/history", labelKey: "delivery.nav.history", icon: "history", permission: "delivery.update", unlessPermission: "delivery.manage" },
];

export const deliveryHref = {
  list: "/dashboard/delivery-partners",
  create: "/dashboard/delivery-partners/new",
  edit: (id) => `/dashboard/delivery-partners/edit?id=${id}`,
  details: (id) => `/dashboard/delivery-partners/details?id=${id}`,
  mine: "/dashboard/deliveries",
  history: "/dashboard/deliveries/history",
  assignments: "/dashboard/assignments",
  // Tracking: customer / shop (order ki), partner (chal rahi delivery)
  track: (orderId) => `/dashboard/orders/track?id=${orderId}`,
  active: (orderId) => `/dashboard/deliveries/active?order=${orderId}`,
  confirm: (orderId) => `/dashboard/deliveries/confirm?order=${orderId}`,
};
