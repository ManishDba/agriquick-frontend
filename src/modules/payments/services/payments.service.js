import { api } from "@/lib/apiClient";

// Backend: /api/payments. Card / UPI PIN kabhi yahan se nahi jaata: online pay gateway ke page par hota hai.

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const getConfig = (shopId) => api.get(`/payments/config${shopId ? `?shopId=${shopId}` : ""}`);

// Super Admin: shop ke bhugtan ke tareeke + shop ka apna gateway
export const getShopSettings = (shopId) => api.get(`/payments/shops/${shopId}/settings`);
export const saveShopSettings = ({ shopId, ...body }) => api.put(`/payments/shops/${shopId}/settings`, body);
export const testShopGateway = ({ shopId, ...body }) => api.post(`/payments/shops/${shopId}/settings/test-gateway`, body);
export const listPayments = (params) => api.get(`/payments${query(params)}`);
export const getOrderPayments = (orderId) => api.get(`/payments/order/${orderId}`);
export const recordPayment = (data) => api.post("/payments", data);
export const refundPayment = ({ id, ...data }) => api.post(`/payments/${id}/refund`, data);
/** orderId, ya { orderId, part: "advance" } (COD ka pehla hissa) */
export const startOnline = (target) => api.post("/payments/online", typeof target === "object" ? target : { orderId: target });
export const verifyOnline = (data) => api.post("/payments/online/verify", data);
export const failOnline = ({ id, reason }) => api.post(`/payments/${id}/fail`, { reason });
export const mockComplete = (data) => api.post("/payments/online/mock-complete", data);
export const getReceipt = (id) => api.blob(`/payments/${id}/receipt`);

// Paisa lene ke khate (UPI / bank / cash counter) + account-wise hisaab
const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null)).toString();
  return s ? `?${s}` : "";
};
export const listAccounts = (params) => api.get(`/payments/accounts${qs(params)}`);
export const createAccount = ({ shopId, ...body }) => api.post(`/payments/shops/${shopId}/accounts`, body);
export const updateAccount = ({ id, ...body }) => api.patch(`/payments/accounts/${id}`, body);
export const removeAccount = (id) => api.delete(`/payments/accounts/${id}`);
