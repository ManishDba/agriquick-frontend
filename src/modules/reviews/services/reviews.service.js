import { api } from "@/lib/apiClient";

// Backend: /api/reviews
const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined && v !== false)).toString();
  return s ? `?${s}` : "";
};

// Padhna (har login user)
export const productReviews = (productId, params) => api.get(`/reviews/products/${productId}${qs(params)}`);
export const ratingSummaries = (productIds) => api.get(`/reviews/summary${qs({ productIds: productIds.join(",") })}`);

// Customer
export const eligible = (productId) => api.get(`/reviews/eligible${qs({ productId })}`);
export const mine = (params) => api.get(`/reviews/mine${qs(params)}`);
/** { orderId, productId, rating, title, comment, images: [File] } */
export const createReview = ({ images = [], ...fields }) => api.upload("/reviews", { ...fields, images });
/** { id, rating, title, comment, removeImageIds: [id], images: [File] } */
export const updateReview = ({ id, images = [], removeImageIds = [], ...fields }) =>
  api.upload(`/reviews/${id}`, { ...fields, removeImageIds: removeImageIds.length ? removeImageIds.join(",") : undefined, images }, "PATCH");
export const deleteReview = (id) => api.delete(`/reviews/${id}`);

// Shop admin / super admin
export const manageReviews = (params) => api.get(`/reviews${qs(params)}`);
export const reply = ({ id, reply }) => api.put(`/reviews/${id}/reply`, { reply });
export const removeReply = (id) => api.delete(`/reviews/${id}/reply`);
export const moderate = ({ id, status, reason, note }) => api.patch(`/reviews/${id}/moderation`, { status, reason, note });
