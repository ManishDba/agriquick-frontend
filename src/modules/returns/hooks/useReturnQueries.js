"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { openFile } from "@/lib/files";
import * as returnsService from "../services/returns.service";

// Maal wapsi ka server data (TanStack Query). type: "sales" (grahak se) | "purchases" (supplier ko).
// Wapsi / refund se stock, order, payment, khata, supplier aur purchase sab badalte hain: unke cache bhi taaze.

export const returnKeys = {
  list: (type, params) => ["returns", type, "list", params],
  detail: (type, id) => ["returns", type, "detail", id],
  sources: (type, params) => ["returns", type, "sources", params],
  source: (type, from) => ["returns", type, "source", from],
  settings: (shopId) => ["returns", "settings", shopId ?? "mine"],
};
const RELATED = ["returns", "inventory", "orders", "payments", "invoices", "khata", "collections", "suppliers", "purchases", "reports", "dashboard"];

const useRefresh = () => {
  const queryClient = useQueryClient();
  return () => RELATED.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
};

export const useReturns = (type, params, { enabled = true } = {}) => useQuery({ queryKey: returnKeys.list(type, params), queryFn: () => returnsService.listReturns(type, params), placeholderData: keepPreviousData, enabled });
export const useReturn = (type, id) => useQuery({ queryKey: returnKeys.detail(type, id), queryFn: () => returnsService.getReturn(type, id), select: (d) => d.return });
export const useReturnSources = (type, params, { enabled = true } = {}) => useQuery({ queryKey: returnKeys.sources(type, params), queryFn: () => returnsService.listSources(type, params), select: (d) => d.sources, placeholderData: keepPreviousData, enabled });
/** Form ka asli bill: hamesha taaza (kitna bacha hai, isi par seema) */
export const useReturnSource = (type, from) => useQuery({ queryKey: returnKeys.source(type, from), queryFn: () => returnsService.getSource(type, from), select: (d) => d.source, enabled: Boolean(from), staleTime: 0, refetchOnWindowFocus: false });

export const useCreateReturn = (type) => {
  const refresh = useRefresh();
  return useMutation({ mutationFn: (data) => returnsService.createReturn(type, data), onSettled: refresh });
};

const useRefundMutation = (mutationFn) => {
  const refresh = useRefresh();
  return useMutation({ mutationFn, onSettled: refresh });
};
export const useConfirmRefund = () => useRefundMutation(({ id, ...data }) => returnsService.confirmRefund(id, data));
export const useRetryRefund = () => useRefundMutation(({ id, ...data }) => returnsService.retryRefund(id, data));
export const useSyncRefund = () => useRefundMutation((id) => returnsService.syncRefund(id));

/** Rasid PDF: "print" naye tab mein, "download" file */
export const useReturnReceipt = () => useMutation({ mutationFn: ({ type, record, mode }) => openFile(() => returnsService.getReceipt(type, record.id), { mode, filename: `${record.number}.pdf` }) });

export const useReturnSettings = (shopId, { enabled = true } = {}) => useQuery({ queryKey: returnKeys.settings(shopId), queryFn: () => returnsService.getSettings(shopId), select: (d) => d.settings, enabled });
export const useSaveReturnSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: returnsService.saveSettings, onSettled: () => queryClient.invalidateQueries({ queryKey: ["returns"] }) });
};
export const useSetCod = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: returnsService.setCod, onSettled: () => queryClient.invalidateQueries({ queryKey: ["payments"] }) });
};
