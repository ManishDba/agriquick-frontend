import { api } from "@/lib/apiClient";

// Backend: /api/reports
const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined && v !== false)).toString();
  return s ? `?${s}` : "";
};

export const getReport = (name, params) => api.get(`/reports/${name}${qs(params)}`);
export const exportReport = (name, params, format) => api.blob(`/reports/export/${name}${qs({ ...params, format, download: format === "xlsx" ? "1" : "" })}`);

// Kharche
export const listExpenses = (params) => api.get(`/reports/expenses/list${qs(params)}`);
export const createExpense = (body) => api.post("/reports/expenses", body);
export const updateExpense = ({ id, ...body }) => api.patch(`/reports/expenses/${id}`, body);
export const deleteExpense = (id) => api.delete(`/reports/expenses/${id}`);
