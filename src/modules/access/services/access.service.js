import { api } from "@/lib/apiClient";

// Backend: /api/access/*  (permission aur shop ki jaanch backend karta hai)

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

// ---- Users ----
export const listUsers = (params) => api.get(`/access/users${query(params)}`);
export const getUserFormOptions = () => api.get("/access/users/options");
export const getUser = (id) => api.get(`/access/users/${id}`);
export const createUser = (data) => api.post("/access/users", data);
export const updateUser = (id, data) => api.patch(`/access/users/${id}`, data);
export const setUserStatus = (id, status) => api.patch(`/access/users/${id}/status`, { status });

// ---- Roles ----
export const listRoles = () => api.get("/access/roles");
export const createRole = (data) => api.post("/access/roles", data);
export const updateRole = (id, data) => api.patch(`/access/roles/${id}`, data);
export const setRolePermissions = (id, permissions) => api.put(`/access/roles/${id}/permissions`, { permissions });
export const deleteRole = (id) => api.delete(`/access/roles/${id}`);

// ---- Permissions ----
export const listPermissions = () => api.get("/access/permissions");
export const createPermission = (data) => api.post("/access/permissions", data);
export const updatePermission = (id, data) => api.patch(`/access/permissions/${id}`, data);
export const deletePermission = (id) => api.delete(`/access/permissions/${id}`);
