import { api } from "@/lib/apiClient";

// Backend: /api/returns (shop admin ko backend apni shop ka hi deta hai). type: "sales" | "purchases"

const query = (params = {}) => {
  const text = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString();
  return text ? `?${text}` : "";
};

export const listReturns = (type, params) => api.get(`/returns/${type}${query(params)}`);
export const getReturn = (type, id) => api.get(`/returns/${type}/${id}`);
export const listSources = (type, params) => api.get(`/returns/${type}/sources${query(params)}`);
export const getSource = (type, from) => api.get(type === "sales" ? `/returns/sales/source${query(from)}` : `/returns/purchases/source/${from.purchaseId}`);
export const createReturn = (type, data) => api.post(`/returns/${type}`, data);
export const getReceipt = (type, id) => api.blob(`/returns/${type}/${id}/receipt`);

export const confirmRefund = (id, data) => api.post(`/returns/sales/${id}/refund/confirm`, data);
export const retryRefund = (id, data) => api.post(`/returns/sales/${id}/refund`, data);
export const syncRefund = (id) => api.post(`/returns/sales/${id}/refund/sync`, {});

// Shop ke niyam: wapsi (yahan) + cash on delivery (payments module ka)
export const getSettings = (shopId) => api.get(`/returns/settings${query({ shopId })}`);
export const saveSettings = (data) => api.patch("/returns/settings", data);
export const setCod = ({ shopId, enabled, advancePercent }) => api.patch(`/payments/shops/${shopId}/cod`, { enabled, advancePercent });
