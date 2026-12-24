import { api } from "@/lib/apiClient";

// Backend: /api/shops  (shop admin ko backend sirf apni shop deta hai)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listShops = (params) => api.get(`/shops${query(params)}`);
export const getShop = (id) => api.get(`/shops/${id}`);
export const createShop = (data) => api.post("/shops", data);
export const updateShop = (id, data) => api.patch(`/shops/${id}`, data);
/** status: active | inactive | suspended (suspend par reason zaroori) */
export const setShopStatus = (id, status, reason) => api.patch(`/shops/${id}/status`, { status, ...(reason ? { reason } : {}) });
/** Grahak ke app mein kya dikhe */
export const getCustomerApp = (id) => api.get(`/shops/${id}/customer-app`);
export const setCustomerFeature = (id, key, visible) => api.put(`/shops/${id}/customer-app/${key}`, { visible });
export const uploadShopLogo = (id, file) => api.upload(`/shops/${id}/logo`, { logo: file });
export const removeShopLogo = (id) => api.delete(`/shops/${id}/logo`);
