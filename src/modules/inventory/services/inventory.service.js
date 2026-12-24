import { api } from "@/lib/apiClient";

// Backend: /api/inventory (shop admin ki shop apne aap; platform admin shopId bhejta hai)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listStock = (params) => api.get(`/inventory/stock${query(params)}`);
export const getStockSummary = (shopId) => api.get(`/inventory/summary${query({ shopId })}`);
export const getStockItem = (variantId, shopId) => api.get(`/inventory/stock/${variantId}${query({ shopId })}`);
export const recordMovement = (variantId, data) => api.post(`/inventory/stock/${variantId}/movements`, data);
export const setMinStock = (variantId, data) => api.patch(`/inventory/stock/${variantId}/min-stock`, data);
export const listMovements = (params) => api.get(`/inventory/movements${query(params)}`);
export const getInventorySettings = (shopId) => api.get(`/inventory/settings${query({ shopId })}`);
export const updateInventorySettings = (data) => api.put("/inventory/settings", data);

// Batch + expiry
export const listBatches = (params) => api.get(`/inventory/batches${query(params)}`);
export const getBatchSummary = (shopId) => api.get(`/inventory/batches/summary${query({ shopId })}`);
export const createBatch = (variantId, data) => api.post(`/inventory/stock/${variantId}/batches`, data);
export const updateBatch = (id, data) => api.patch(`/inventory/batches/${id}`, data);
