import { api } from "@/lib/apiClient";

// Backend: /api/notifications
const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined && v !== false)).toString();
  return s ? `?${s}` : "";
};

// Apni suchnayein (har user sirf apni)
export const listNotifications = ({ status = "", category = "", page = 1, limit = 10 } = {}) => api.get(`/notifications${qs({ status, category, page, limit })}`);
export const unreadCount = () => api.get("/notifications/unread-count");
export const markRead = (id) => api.post(`/notifications/${id}/read`, {});
export const markUnread = (id) => api.post(`/notifications/${id}/unread`, {});
export const markAllRead = (category) => api.post("/notifications/read-all", category ? { category } : {});

// Pasand
export const getPreferences = () => api.get("/notifications/preferences");
export const savePreferences = (body) => api.put("/notifications/preferences", body);

// Templates (super admin)
export const listTemplates = () => api.get("/notifications/templates");
export const saveTemplate = (body) => api.put("/notifications/templates", body);
export const setTemplateActive = (body) => api.patch("/notifications/templates/active", body);
export const resetTemplate = (body) => api.post("/notifications/templates/reset", body);
export const previewTemplate = (body) => api.post("/notifications/templates/preview", body);

// Outbox: EMAIL / SMS / WhatsApp ka itihaas (notification.manage)
export const listDeliveries = (params) => api.get(`/notifications/deliveries${qs(params)}`);
export const retryDelivery = (id) => api.post(`/notifications/deliveries/${id}/retry`, {});
