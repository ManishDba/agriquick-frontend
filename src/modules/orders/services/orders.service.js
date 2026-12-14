import { api } from "@/lib/apiClient";

// Backend: /api/orders (customer apne, shop admin apni shop ke, platform sab)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listOrders = (params) => api.get(`/orders${query(params)}`);
export const getOrder = (id) => api.get(`/orders/${id}`);
export const getCheckoutInfo = (shopId) => api.get(`/orders/checkout${query({ shopId })}`);
export const placeOrder = (data) => api.post("/orders", data);
// Address book (customer)
export const listAddresses = () => api.get("/orders/addresses");
export const saveAddress = ({ id, ...body }) => (id ? api.patch(`/orders/addresses/${id}`, body) : api.post("/orders/addresses", body));
export const deleteAddress = (id) => api.delete(`/orders/addresses/${id}`);
export const changeStatus = ({ id, status, note }) => api.post(`/orders/${id}/status`, { status, note });
export const cancelOrder = ({ id, reason }) => api.post(`/orders/${id}/cancel`, { reason });
export const setDiscount = ({ id, discount }) => api.patch(`/orders/${id}/discount`, { discount });
