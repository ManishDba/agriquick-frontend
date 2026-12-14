import { api } from "@/lib/apiClient";

// Backend: /api/collections (history = payments + khata ko padh kar; reminders)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listHistory = (params) => api.get(`/collections/history${query(params)}`);
export const getHistoryReport = (params) => api.blob(`/collections/history/report${query(params)}`);
export const getKhataReceipt = (entryId) => api.blob(`/collections/receipts/khata/${entryId}`);
export const getPaymentReceipt = (paymentId) => api.blob(`/payments/${paymentId}/receipt`);
export const getDues = (params) => api.get(`/collections/dues${query(params)}`);
export const listReminders = (params) => api.get(`/collections/reminders${query(params)}`);
export const getSettings = (params) => api.get(`/collections/reminders/settings${query(params)}`);
export const saveSettings = (data) => api.put("/collections/reminders/settings", data);
export const previewReminder = (accountId) => api.get(`/collections/reminders/preview${query({ accountId })}`);
export const sendReminder = (data) => api.post("/collections/reminders", data);
