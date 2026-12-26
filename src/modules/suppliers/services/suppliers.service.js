import { api } from "@/lib/apiClient";

// Backend: /api/suppliers (shop admin ko backend sirf apni shop ke deta hai)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "" && value !== false) search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listSuppliers = (params) => api.get(`/suppliers${query(params)}`);
export const getSupplier = (id) => api.get(`/suppliers/${id}`);
export const listSupplierTransactions = (id, params) => api.get(`/suppliers/${id}/transactions${query(params)}`);
export const createSupplier = (data) => api.post("/suppliers", data);
export const updateSupplier = (id, data) => api.patch(`/suppliers/${id}`, data);
export const paySupplier = (id, data) => api.post(`/suppliers/${id}/payments`, data);
export const setSupplierStatus = (id, status) => api.patch(`/suppliers/${id}/status`, { status });
