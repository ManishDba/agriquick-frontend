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
// Ek shop ke modules (kis shop ko kya diya)
export const useShopModules = (shopId) => useQuery({ queryKey: ["platform", "shop-modules", String(shopId)], queryFn: () => api.get(`/platform/shops/${shopId}/modules`) });
export const useSetShopModule = (shopId) => useChange(({ name, enabled }) => api.put(`/platform/shops/${shopId}/modules/${name}`, { enabled }), [["cart"], ["payments"], ["shops"]]);
export const useSetPlan = () => useChange(({ shopId, ...body }) => api.patch(`/platform/shops/${shopId}/plan`, body), [["shops"]]);
export const useAnnounce = () => useChange((body) => api.post("/platform/announcements", body));

// Login OTP settings (backend /api/auth/otp-settings, sirf SUPER_ADMIN). Secret kabhi wapas nahi aata (sirf "saved ••••1234").
const otpKey = (shopId) => ["platform", "otp", shopId ? String(shopId) : "global"];
const otpPath = (shopId) => `/auth/otp-settings${shopId ? `?shopId=${shopId}` : ""}`;
export const useOtpSettings = (shopId) => useQuery({ queryKey: otpKey(shopId), queryFn: () => api.get(otpPath(shopId)) });
export const useSaveOtpSettings = () => useChange((body) => api.put("/auth/otp-settings", body));
export const useResetShopOtp = () => useChange((shopId) => api.delete(`/auth/otp-settings/shops/${shopId}`));
// Test: kuch save nahi hota (sirf audit log)
export const useTestOtpConnection = () => useMutation({ mutationFn: (body) => api.post("/auth/otp-settings/test-connection", body).then((d) => d.result) });
export const useSendTestOtp = () => useMutation({ mutationFn: (body) => api.post("/auth/otp-settings/test-otp", body).then((d) => d.result) });
