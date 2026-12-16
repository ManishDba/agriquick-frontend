import { api } from "@/lib/apiClient";

// Backend: /api/products (shop admin ko backend global + apne hi deta hai, apne daam ke saath)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listProducts = (params) => api.get(`/products${query(params)}`);
export const getProduct = (id) => api.get(`/products/${id}`);
export const createProduct = (data) => api.post("/products", data);
export const updateProduct = (id, data) => api.patch(`/products/${id}`, data);
export const setProductStatus = (id, status) => api.patch(`/products/${id}/status`, { status });
export const setShopPrice = (id, variantId, data) => api.put(`/products/${id}/variants/${variantId}/shop-price`, data);
export const clearShopPrice = (id, variantId) => api.delete(`/products/${id}/variants/${variantId}/shop-price`);
// meta: { altText, source, license } (khaali chhodo to backend: product ka naam / kisne daali)
export const addProductImage = (id, file, meta = {}) => api.upload(`/products/${id}/images`, { ...meta, image: file });
export const updateImageMeta = (id, imageId, meta) => api.patch(`/products/${id}/images/${imageId}`, meta);
export const removeProductImage = (id, imageId) => api.delete(`/products/${id}/images/${imageId}`);
export const makePrimaryImage = (id, imageId) => api.patch(`/products/${id}/images/${imageId}/primary`, {});
