"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as service from "../services/dashboard.service";

// Dashboard: ek query (banawat + data). Har 60 sec taaza (tab chhupa ho to nahi). Banawat badli -> naya data.
export const useDashboard = (params, { enabled = true } = {}) =>
  useQuery({
    queryKey: ["dashboard", params],
    queryFn: () => service.getDashboard(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    enabled,
  });

const useLayoutChange = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dashboard"] }) });
};
export const useSaveLayout = () => useLayoutChange(service.saveLayout);
export const useResetLayout = () => useLayoutChange(service.resetLayout);
