import { api } from "@/lib/apiClient";

// Backend: /api/notifications (har user sirf apni)
export const listNotifications = ({ unreadOnly = false, page = 1, limit = 10 } = {}) =>
  api.get(`/notifications?page=${page}&limit=${limit}${unreadOnly ? "&unreadOnly=true" : ""}`);
export const unreadCount = () => api.get("/notifications/unread-count");
export const markRead = (id) => api.post(`/notifications/${id}/read`, {});
export const markAllRead = () => api.post("/notifications/read-all", {});
