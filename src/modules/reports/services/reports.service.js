import { api } from "@/lib/apiClient";

// Backend: /api/reports
const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined && v !== false)).toString();
  return s ? `?${s}` : "";
};

export const getReport = (name, params) => api.get(`/reports/${name}${qs(params)}`);
export const exportReport = (name, params, format) => api.blob(`/reports/export/${name}${qs({ ...params, format, download: format === "xlsx" ? "1" : "" })}`);

// Kharche (backend: expenses module, /api/expenses)
export const exportExpenses = (params, format) => api.blob(`/expenses/export${qs({ ...params, format, download: format === "xlsx" ? "1" : "" })}`);
export const listExpenses = (params) => api.get(`/expenses${qs(params)}`);
export const createExpense = (body) => api.post("/expenses", body);
export const updateExpense = ({ id, ...body }) => api.patch(`/expenses/${id}`, body);
export const deleteExpense = (id) => api.delete(`/expenses/${id}`);
