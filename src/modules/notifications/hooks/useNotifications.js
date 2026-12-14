"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as service from "../services/notifications.service";

// Suchnayein: unread ginti har 30 second (tab chhupa ho to nahi), list sirf menu khulne par.
export const useUnreadCount = ({ enabled = true } = {}) =>
  useQuery({ queryKey: ["notifications", "count"], queryFn: service.unreadCount, select: (d) => d.unread, refetchInterval: 30_000, refetchIntervalInBackground: false, enabled });

export const useNotificationList = ({ enabled }) =>
  useQuery({ queryKey: ["notifications", "list"], queryFn: () => service.listNotifications({ limit: 10 }), enabled });

const useRefresh = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }) });
};
export const useMarkRead = () => useRefresh(service.markRead);
export const useMarkAllRead = () => useRefresh(service.markAllRead);
