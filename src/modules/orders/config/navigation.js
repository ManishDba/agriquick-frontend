import { cartHref } from "@/modules/cart/config/navigation";

// Orders menu: shop/platform "Orders" (order.manage), customer "Mere orders" (order.create).
// Delivery partner (sirf order.view) ko delivery module ka menu milega.
export const ordersNavigation = [
  {
    href: "/dashboard/orders",
    labelKey: "orders.nav",
    labelKeyByScope: { self: "orders.navMine" },
    icon: "receipt",
    anyPermission: ["order.manage", "order.create"],
  },
];

export const orderHref = {
  list: "/dashboard/orders",
  // placed: "order diya" sandesh; pay: online chuna tha -> payment apne aap shuru
  details: (id, { placed = false, pay = false } = {}) => `/dashboard/orders/details?id=${id}${placed ? "&placed=1" : ""}${pay ? "&pay=1" : ""}`,
  checkout: cartHref.checkout,
};
