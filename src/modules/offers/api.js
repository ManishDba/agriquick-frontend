"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";

// Backend: /api/offers (service + hooks ek jagah - chhota module)
const qs = (p = {}) => {
  const s = new URLSearchParams(Object.entries(p).filter(([, v]) => v !== "" && v !== null && v !== undefined)).toString();
  return s ? `?${s}` : "";
};

export const useOffers = (params) => useQuery({ queryKey: ["offers", "list", params], queryFn: () => api.get(`/offers${qs(params)}`), placeholderData: keepPreviousData });
export const useActiveOffers = (shopId, { enabled = true } = {}) => useQuery({ queryKey: ["offers", "active", shopId], queryFn: () => api.get(`/offers/active${qs({ shopId })}`), select: (d) => d.offers, enabled, staleTime: 60_000 });

const useChange = (fn) => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["offers"] }) });
};
export const useSaveOffer = () => useChange(({ id, ...body }) => (id ? api.patch(`/offers/${id}`, body) : api.post("/offers", body)));
export const useDeleteOffer = () => useChange((id) => api.delete(`/offers/${id}`));
