import { api } from "@/lib/apiClient";

// Backend: /api/dashboard
const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined)).toString();
  return s ? `?${s}` : "";
};

/** Ek request: banawat + dikhne wale widgets ka data */
export const getDashboard = (params) => api.get(`/dashboard${qs(params)}`);
export const saveLayout = (widgets) => api.put("/dashboard/layout", { widgets });
export const resetLayout = () => api.delete("/dashboard/layout");
/** Shop admin: "shuru kaise karein" steps (ho gaya / baaki) */
export const getSetupGuide = () => api.get("/dashboard/setup");
