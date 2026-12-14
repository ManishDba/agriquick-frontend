// Customer: "Mere reviews" (review.create). Shop admin (review.reply) / super admin (review.moderate): "Reviews".
export const reviewsNavigation = [
  { href: "/dashboard/reviews/mine", labelKey: "reviews.nav.mine", icon: "star", permission: "review.create", scopes: ["self"] },
  { href: "/dashboard/reviews", labelKey: "reviews.nav.manage", icon: "star", anyPermission: ["review.reply", "review.moderate"], scopes: ["shop", "platform"], exact: true },
];

export const reviewsHref = {
  mine: "/dashboard/reviews/mine",
  manage: "/dashboard/reviews",
  manageProduct: (productId) => `/dashboard/reviews?product=${productId}`,
};
