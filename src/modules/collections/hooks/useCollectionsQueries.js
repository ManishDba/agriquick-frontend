"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { openFile } from "@/lib/files";
import * as service from "../services/collections.service";

// Payment history + dues + reminders (TanStack Query). Reminder bheja -> dues (aakhri reminder) + itihaas taaze.

export const useHistory = (params) => useQuery({ queryKey: ["collections", "history", params], queryFn: () => service.listHistory(params), placeholderData: keepPreviousData });
export const useDues = (params) => useQuery({ queryKey: ["collections", "dues", params], queryFn: () => service.getDues(params), placeholderData: keepPreviousData });
export const useReminders = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: ["collections", "reminders", params], queryFn: () => service.listReminders(params), placeholderData: keepPreviousData, enabled });
export const useReminderSettings = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: ["collections", "settings", params], queryFn: () => service.getSettings(params), select: (d) => d.settings, enabled });
export const useReminderPreview = (accountId) =>
  useQuery({ queryKey: ["collections", "preview", accountId], queryFn: () => service.previewReminder(accountId), select: (d) => d.preview, enabled: accountId != null, staleTime: 0 });

const useRefresh = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => queryClient.invalidateQueries({ queryKey: ["collections"] }) });
};
export const useSendReminder = () => useRefresh(service.sendReminder);
export const useSaveReminderSettings = () => useRefresh(service.saveSettings);

/** PDF: report / receipt -> "print" naye tab mein, "download" file */
export const usePdf = () =>
  useMutation({
    mutationFn: ({ kind, item, params, mode }) => {
      if (kind === "report") return openFile(() => service.getHistoryReport(params), { mode, filename: `payment-history-${new Date().toISOString().slice(0, 10)}.pdf` });
      const fetcher = item.source === "khata" ? () => service.getKhataReceipt(item.id) : () => service.getPaymentReceipt(item.id);
      return openFile(fetcher, { mode, filename: `${item.ref}.pdf` });
    },
  });
