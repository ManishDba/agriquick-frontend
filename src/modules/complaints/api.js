"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";

// Backend: /api/complaints
const qs = (p = {}) => {
  const s = new URLSearchParams(Object.entries(p).filter(([, v]) => v !== "" && v !== null && v !== undefined && v !== false)).toString();
  return s ? `?${s}` : "";
};

export const useComplaints = (params) => useQuery({ queryKey: ["complaints", "list", params], queryFn: () => api.get(`/complaints${qs(params)}`), placeholderData: keepPreviousData });
export const useComplaint = (id) => useQuery({ queryKey: ["complaints", "one", id], queryFn: () => api.get(`/complaints/${id}`), select: (d) => d.complaint, enabled: Boolean(id) });
/** Customer ke apne orders (shikayat mein order chunne ke liye) - orders module ki list */
export const useMyOrders = ({ enabled }) => useQuery({ queryKey: ["complaints", "my-orders"], queryFn: () => api.get("/orders?limit=30"), select: (d) => d.orders, enabled });

const useChange = (fn) => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["complaints"] }) });
};
export const useCreateComplaint = () => useChange((body) => api.post("/complaints", body));
export const useReply = () => useChange(({ id, ...body }) => api.post(`/complaints/${id}/messages`, body));
export const useUpdateComplaint = () => useChange(({ id, ...body }) => api.patch(`/complaints/${id}`, body));
