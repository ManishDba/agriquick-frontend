"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { openFile } from "@/lib/files";
import * as service from "../services/reports.service";

// Reports (sirf padhna): filters badle -> naya data, purana dikhta rahe jab tak naya aaye.
export const useReport = (name, params, { enabled = true } = {}) =>
  useQuery({ queryKey: ["reports", name, params], queryFn: () => service.getReport(name, params), placeholderData: keepPreviousData, enabled, staleTime: 30_000 });

/** PDF (naye tab mein) / Excel (download) */
export const useExportReport = () =>
  useMutation({
    mutationFn: ({ name, params, format }) =>
      openFile(() => service.exportReport(name, params, format), { mode: format === "pdf" ? "print" : "download", filename: `agriquick-${name}-${params.from || ""}-${params.to || ""}.${format}` }),
  });

export const useExportExpenses = () =>
  useMutation({
    mutationFn: ({ params, format }) =>
      openFile(() => service.exportExpenses(params, format), { mode: format === "pdf" ? "print" : "download", filename: `agriquick-expenses-${params.from || ""}-${params.to || ""}.${format}` }),
  });

export const useExpenses = (params) => useQuery({ queryKey: ["reports", "expenses-list", params], queryFn: () => service.listExpenses(params), placeholderData: keepPreviousData });
const useChange = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reports"] }) });
};
export const useCreateExpense = () => useChange(service.createExpense);
export const useUpdateExpense = () => useChange(service.updateExpense);
export const useDeleteExpense = () => useChange(service.deleteExpense);
