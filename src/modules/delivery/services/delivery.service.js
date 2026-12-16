import { api } from "@/lib/apiClient";

// Backend: /api/delivery (partners = DELIVERY_PARTNER users + profile; assign; partner khud /me)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listPartners = (params) => api.get(`/delivery/partners${query(params)}`);
export const getPartner = (id) => api.get(`/delivery/partners/${id}`);
export const createPartner = (data) => api.post("/delivery/partners", data);
export const updatePartner = (id, data) => api.patch(`/delivery/partners/${id}`, data);
export const setStatus = (id, status) => api.patch(`/delivery/partners/${id}/status`, { status });
export const setVerification = (id, data) => api.patch(`/delivery/partners/${id}/verification`, data);
export const setAvailability = (id, availability) => api.patch(`/delivery/partners/${id}/availability`, { availability });
export const uploadPhoto = (id, file) => api.upload(`/delivery/partners/${id}/photo`, { photo: file });
export const removePhoto = (id) => api.delete(`/delivery/partners/${id}/photo`);
export const partnerOrders = (id, params) => api.get(`/delivery/partners/${id}/orders${query(params)}`);

export const assignablePartners = (orderId) => api.get(`/delivery/orders/${orderId}/partners`);
export const assignOrder = (orderId, partnerId, note) => api.put(`/delivery/orders/${orderId}/partner`, { partnerId, note });
export const unassignOrder = (orderId, reason) => api.delete(`/delivery/orders/${orderId}/partner${query({ reason })}`);
export const getBoard = (params) => api.get(`/delivery/assignments/board${query(params)}`);
export const listAssignments = (params) => api.get(`/delivery/assignments${query(params)}`);
export const myAssignments = () => api.get("/delivery/me/assignments");
export const acceptAssignment = (id) => api.post(`/delivery/me/assignments/${id}/accept`, {});
export const rejectAssignment = (id, reason) => api.post(`/delivery/me/assignments/${id}/reject`, { reason });

export const getMe = () => api.get("/delivery/me");
export const myOrders = (params) => api.get(`/delivery/me/orders${query(params)}`);
export const setMyAvailability = (availability) => api.patch("/delivery/me/availability", { availability });

// Tracking
export const getTracking = (orderId) => api.get(`/delivery/orders/${orderId}/tracking`);
export const updateDeliveryStatus = (assignmentId, data) => api.post(`/delivery/me/assignments/${assignmentId}/status`, data);
export const setLocationSharing = (enabled) => api.patch("/delivery/me/location-sharing", { enabled });
export const sendLocation = (point) => api.post("/delivery/me/location", point);
export const setDropLocation = (orderId, point) => api.put(`/delivery/orders/${orderId}/drop-location`, point);
export const removeDropLocation = (orderId) => api.delete(`/delivery/orders/${orderId}/drop-location`);

// Delivery proof (multipart: fields + photos[] + signature)
export const confirmDelivery = (assignmentId, { photos = [], signature = null, ...fields }) =>
  api.upload(`/delivery/me/assignments/${assignmentId}/confirm`, { ...fields, photos, signature });
export const getProof = (orderId) => api.get(`/delivery/orders/${orderId}/proof`);
export const proofFile = (orderId, fileId) => api.blob(`/delivery/orders/${orderId}/proof/files/${fileId}`);
export const regenerateOtp = (orderId) => api.post(`/delivery/orders/${orderId}/delivery-otp`, {});
/** Partner: wahi OTP customer ko dobara (SMS / WhatsApp / email). Code partner ko kabhi nahi milta. */
export const resendOtpToCustomer = (assignmentId) => api.post(`/delivery/me/assignments/${assignmentId}/send-otp`, {});
