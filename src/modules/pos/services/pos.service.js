import { api } from "@/lib/apiClient";

// Backend: /api/pos. Daam, batch, stock aur kul rakam HAMESHA backend se (quote); yahan koi hisaab nahi.

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const getConfig = (shopId) => api.get(`/pos/config${query({ shopId })}`);
export const listProducts = (params) => api.get(`/pos/products${query(params)}`);
export const lookup = (params) => api.get(`/pos/lookup${query(params)}`);
export const linkBarcode = (data) => api.post("/pos/barcodes", data);
export const quote = (data) => api.post("/pos/quote", data);
export const createSale = (data) => api.post("/pos/sales", data);
export const getSale = (orderId) => api.get(`/pos/sales/${orderId}`);
