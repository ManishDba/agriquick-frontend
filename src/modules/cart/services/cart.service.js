import { api } from "@/lib/apiClient";

// Backend: /api/cart (har user ki apni cart/wishlist, shop-wise)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "" && value !== false) search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listShops = () => api.get("/cart/shops");
export const listCatalog = (params) => api.get(`/cart/catalog${query(params)}`);
export const getCatalogProduct = ({ id, shopId }) => api.get(`/cart/catalog/${id}${query({ shopId })}`);

export const getCart = (shopId) => api.get(`/cart${query({ shopId })}`);
export const addItem = ({ shopId, variantId, quantity }) => api.post("/cart/items", { shopId, variantId, quantity });
export const updateItem = ({ id, quantity }) => api.patch(`/cart/items/${id}`, { quantity });
export const removeItem = ({ id }) => api.delete(`/cart/items/${id}`);
export const clearCart = ({ shopId }) => api.delete(`/cart${query({ shopId })}`);
export const validateCart = ({ shopId }) => api.post("/cart/validate", { shopId });

export const getWishlist = (shopId) => api.get(`/cart/wishlist${query({ shopId })}`);
export const addToWishlist = ({ shopId, productId }) => api.put(`/cart/wishlist/${productId}`, { shopId });
export const removeFromWishlist = ({ shopId, productId }) => api.delete(`/cart/wishlist/${productId}${query({ shopId })}`);

// Guest (bina login): browser cart ka hisaab; login ke baad account mein jodna
export const previewGuestCart = ({ shopId, items }) => api.post("/cart/guest/preview", { shopId, items });
export const mergeGuestCart = ({ shopId, items }) => api.post("/cart/merge", { shopId, items });

// Home page (public): shop ki jaankari + categories + do product sections
export const getStorefront = (shopId) => api.get(`/cart/storefront${query({ shopId })}`);
