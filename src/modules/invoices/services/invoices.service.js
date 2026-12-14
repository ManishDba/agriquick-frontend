import { api } from "@/lib/apiClient";

// Backend: /api/invoices (customer apne, shop admin apni shop ke, platform sab)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listInvoices = (params) => api.get(`/invoices${query(params)}`);
export const getInvoice = (id) => api.get(`/invoices/${id}`);
export const getOrderInvoice = (orderId) => api.get(`/invoices/order/${orderId}`);
export const generateInvoice = (orderId) => api.post("/invoices", { orderId });
export const getInvoicePdf = (id) => api.blob(`/invoices/${id}/pdf`);
