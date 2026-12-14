import { api } from "@/lib/apiClient";

// Backend: /api/audit (sirf padhna)
const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined)).toString();
  return s ? `?${s}` : "";
};

export const listLogs = (params) => api.get(`/audit${qs(params)}`);
export const getLog = (id) => api.get(`/audit/${id}`);
export const exportLogs = (params, format) => api.blob(`/audit/export${qs({ ...params, format })}`);
