"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as service from "../services/notifications.service";

// Suchnayein: unread ginti har 30 second (tab chhupa ho to nahi), bell ki list sirf menu khulne par.
export const useUnreadCount = ({ enabled = true } = {}) =>
  useQuery({ queryKey: ["notifications", "count"], queryFn: service.unreadCount, select: (d) => d.unread, refetchInterval: 30_000, refetchIntervalInBackground: false, enabled });

export const useNotificationList = ({ enabled }) =>
  useQuery({ queryKey: ["notifications", "list", "bell"], queryFn: () => service.listNotifications({ limit: 10 }), enabled });

/** Notification center: filters + pages */
export const useNotificationHistory = (params) =>
  useQuery({ queryKey: ["notifications", "list", params], queryFn: () => service.listNotifications(params), placeholderData: keepPreviousData });

const useRefresh = (mutationFn, key = ["notifications"]) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => queryClient.invalidateQueries({ queryKey: key }) });
};
export const useMarkRead = () => useRefresh(service.markRead);
export const useMarkUnread = () => useRefresh(service.markUnread);
export const useMarkAllRead = () => useRefresh(service.markAllRead);

// Pasand
export const usePreferences = () => useQuery({ queryKey: ["notifications", "preferences"], queryFn: service.getPreferences, select: (d) => d.preferences });
export const useSavePreferences = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: service.savePreferences,
    onSuccess: (d) => queryClient.setQueryData(["notifications", "preferences"], d),
  });
};

// Templates (admin)
export const useTemplates = () => useQuery({ queryKey: ["notifications", "templates"], queryFn: service.listTemplates });
const useTemplateChange = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications", "templates"] }) });
};
export const useSaveTemplate = () => useTemplateChange(service.saveTemplate);
export const useTemplateActive = () => useTemplateChange(service.setTemplateActive);
export const useResetTemplate = () => useTemplateChange(service.resetTemplate);
export const usePreviewTemplate = () => useMutation({ mutationFn: service.previewTemplate });

// Outbox (admin)
export const useDeliveries = (params) =>
  useQuery({ queryKey: ["notifications", "deliveries", params], queryFn: () => service.listDeliveries(params), placeholderData: keepPreviousData });
export const useRetryDelivery = () => useRefresh(service.retryDelivery, ["notifications", "deliveries"]);
