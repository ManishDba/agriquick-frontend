import { api } from "@/lib/apiClient";

// Backend: /api/theme
// target = "platform" | { shopId }
const base = (target) => (target === "platform" ? "/theme/platform" : `/theme/shops/${target.shopId}`);

/** Dikhne wali theme (login nahi chahiye). shopId null = sirf platform theme */
export const getEffectiveTheme = (shopId) => api.get(`/theme?shopId=${shopId ?? "none"}`);

export const getThemeSettings = (target) => api.get(base(target));
export const saveThemeSettings = (target, data) => api.put(base(target), data);
export const resetThemeSettings = (target) => api.delete(base(target));
/** kind: logo | favicon | banner */
export const uploadThemeAsset = (target, kind, file) => api.upload(`${base(target)}/assets/${kind}`, { image: file });
export const removeThemeAsset = (target, kind) => api.delete(`${base(target)}/assets/${kind}`);
