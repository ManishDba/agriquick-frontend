import { api } from "@/lib/apiClient";

// Backend: /api/brands (global + shop; shop admin ko backend global + apne hi deta hai)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listBrands = (params) => api.get(`/brands${query(params)}`);
export const getBrand = (id) => api.get(`/brands/${id}`);
export const createBrand = (data) => api.post("/brands", data);
export const updateBrand = (id, data) => api.patch(`/brands/${id}`, data);
export const setBrandStatus = (id, status) => api.patch(`/brands/${id}/status`, { status });
export const deleteBrand = (id) => api.delete(`/brands/${id}`);
export const uploadBrandLogo = (id, file) => api.upload(`/brands/${id}/logo`, { logo: file });
export const removeBrandLogo = (id) => api.delete(`/brands/${id}/logo`);
/** Customers ke liye chalu brands (login nahi) */
export const getPublicBrands = (shopId) => api.get(`/brands/public${query({ shopId: shopId ?? "none" })}`);
