import { api } from "@/lib/apiClient";

// Backend: /api/categories (global + shop; shop admin ko backend global + apni hi deta hai)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const listCategories = (params) => api.get(`/categories${query(params)}`);
export const getCategoryTree = (shopId) => api.get(`/categories/tree${query({ shopId })}`);
export const getCategory = (id) => api.get(`/categories/${id}`);
export const createCategory = (data) => api.post("/categories", data);
export const updateCategory = (id, data) => api.patch(`/categories/${id}`, data);
export const setCategoryStatus = (id, status) => api.patch(`/categories/${id}/status`, { status });
export const deleteCategory = (id) => api.delete(`/categories/${id}`);
export const uploadCategoryImage = (id, file) => api.upload(`/categories/${id}/image`, { image: file });
export const removeCategoryImage = (id) => api.delete(`/categories/${id}/image`);
/** Customers ke liye chalu categories ka ped (login nahi) */
export const getPublicCategories = (shopId) => api.get(`/categories/public${query({ shopId: shopId ?? "none" })}`);
