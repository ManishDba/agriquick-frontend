import { api } from "@/lib/apiClient";

// Backend: /api/purchases (shop admin ko backend apni shop ke hi deta hai)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listPurchases = (params) => api.get(`/purchases${query(params)}`);
export const getPurchase = (id) => api.get(`/purchases/${id}`);
export const lookupVariants = (params) => api.get(`/purchases/lookup/variants${query(params)}`);
export const createPurchase = (data) => api.post("/purchases", data);
export const updatePurchase = (id, data) => api.patch(`/purchases/${id}`, data);
export const markOrdered = (id) => api.post(`/purchases/${id}/order`, {});
export const receivePurchase = (id, data) => api.post(`/purchases/${id}/receive`, data);
export const cancelPurchase = (id, data) => api.post(`/purchases/${id}/cancel`, data);
export const recordPayment = (id, data) => api.post(`/purchases/${id}/payments`, data);