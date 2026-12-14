"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { SERVER_MODULES_KEY } from "@/components/ServerModules";

// Backend: /api/platform (sirf SUPER_ADMIN)
export const useOverview = () => useQuery({ queryKey: ["platform", "overview"], queryFn: () => api.get("/platform/overview"), select: (d) => d.overview, staleTime: 30_000 });
export const useGeneral = () => useQuery({ queryKey: ["platform", "settings"], queryFn: () => api.get("/platform/settings"), select: (d) => d.settings });
export const useModules = () => useQuery({ queryKey: ["platform", "modules"], queryFn: () => api.get("/platform/modules"), select: (d) => d.modules });
export const usePlans = () => useQuery({ queryKey: ["platform", "plans"], queryFn: () => api.get("/platform/plans"), select: (d) => d.plans });
export const useAnnouncements = (page) => useQuery({ queryKey: ["platform", "announcements", page], queryFn: () => api.get(`/platform/announcements?page=${page}`), placeholderData: keepPreviousData });

const useChange = (fn, extraKeys = []) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["platform"] });
      for (const k of extraKeys) qc.invalidateQueries({ queryKey: k });
    },
  });
};
export const useSaveGeneral = () => useChange((body) => api.put("/platform/settings", body));
// Module switch badla -> poore app ka menu / pages bhi (ServerModules)
export const useSetModule = () => useChange(({ name, enabled }) => api.put(`/platform/modules/${name}`, { enabled }), [SERVER_MODULES_KEY]);
export const useSetPlan = () => useChange(({ shopId, ...body }) => api.patch(`/platform/shops/${shopId}/plan`, body), [["shops"]]);
export const useAnnounce = () => useChange((body) => api.post("/platform/announcements", body));
