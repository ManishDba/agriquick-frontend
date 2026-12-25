import { api } from "@/lib/apiClient";

// Backend: /api/khata (customer apne, shop admin apni shop ke, platform sab)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const searchCustomers = (params) => api.get(`/khata/customers${query(params)}`);
export const getSummary = (params) => api.get(`/khata/summary${query(params)}`);
export const listAccounts = (params) => api.get(`/khata/accounts${query(params)}`);
export const getAccount = (id) => api.get(`/khata/accounts/${id}`);
export const createAccount = (data) => api.post("/khata/accounts", data);
export const updateAccount = (id, data) => api.patch(`/khata/accounts/${id}`, data);
export const listEntries = (id, params) => api.get(`/khata/accounts/${id}/entries${query(params)}`);
export const addEntry = (id, data) => api.post(`/khata/accounts/${id}/entries`, data);
export const reverseEntry = (entryId, data) => api.post(`/khata/entries/${entryId}/reverse`, data);
// Grahak apna khata online chukaye (payments ka useOnlineCheckout isi se chalta hai)
export const khataCheckout = {
  start: ({ accountId, amount }) => api.post(`/khata/accounts/${accountId}/pay-online`, { amount }),
  verify: (data) => api.post("/khata/online/verify", data),
  fail: ({ id, reason }) => api.post(`/khata/online/${id}/fail`, { reason }),
  mockComplete: (data) => api.post("/khata/online/mock-complete", data),
};
export const getStatement = (id, params) => api.blob(`/khata/accounts/${id}/statement${query(params)}`);
