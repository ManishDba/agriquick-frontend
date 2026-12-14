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

export const getConfig = () => api.get("/payments/config");
export const listPayments = (params) => api.get(`/payments${query(params)}`);
export const getOrderPayments = (orderId) => api.get(`/payments/order/${orderId}`);
export const recordPayment = (data) => api.post("/payments", data);
export const refundPayment = ({ id, ...data }) => api.post(`/payments/${id}/refund`, data);
export const startOnline = (orderId) => api.post("/payments/online", { orderId });
export const verifyOnline = (data) => api.post("/payments/online/verify", data);
export const failOnline = ({ id, reason }) => api.post(`/payments/${id}/fail`, { reason });
export const mockComplete = (data) => api.post("/payments/online/mock-complete", data);
export const getReceipt = (id) => api.blob(`/payments/${id}/receipt`);
