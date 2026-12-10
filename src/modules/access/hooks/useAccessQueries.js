"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as accessService from "../services/access.service";

// Access module ka saara server data TanStack Query se (cache + loading + error).
// Koi bhi badlaav (user/role/permission) -> poora "access" cache dobara laao,
// kyunki role ki permission badle to users ki permissions bhi badalti hain.

export const accessKeys = {
  all: ["access"],
  users: (params) => ["access", "users", params],
  user: (id) => ["access", "user", id],
  userOptions: ["access", "user-options"],
  roles: ["access", "roles"],
  permissions: ["access", "permissions"],
};

// ---- Queries ----
export const useUsers = (params) =>
  useQuery({
    queryKey: accessKeys.users(params),
    queryFn: () => accessService.listUsers(params),
    placeholderData: keepPreviousData, // naya page aate tak purana dikhe (table na jhapke)
  });

export const useUser = (id) =>
  useQuery({
    queryKey: accessKeys.user(id),
    queryFn: () => accessService.getUser(id),
    enabled: id != null,
    select: (data) => data.user,
  });

export const useUserFormOptions = ({ enabled = true } = {}) =>
  useQuery({ queryKey: accessKeys.userOptions, queryFn: accessService.getUserFormOptions, enabled, staleTime: 5 * 60_000 });

export const useRoles = () =>
  useQuery({ queryKey: accessKeys.roles, queryFn: accessService.listRoles, select: (d) => d.roles });

export const usePermissions = () =>
  useQuery({ queryKey: accessKeys.permissions, queryFn: accessService.listPermissions, select: (d) => d.permissions });

// ---- Mutations (kaam hone par access cache refresh) ----
const useAccessMutation = (mutationFn, extraInvalidate = []) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accessKeys.all });
      for (const key of extraInvalidate) queryClient.invalidateQueries({ queryKey: key });
    },
  });
};

/** { id?, data } -> id ho to update, warna create. User shops ki team mein bhi dikhte hain. */
export const useSaveUser = () =>
  useAccessMutation(({ id, data }) => (id ? accessService.updateUser(id, data) : accessService.createUser(data)), [["shops"]]);

export const useSetUserStatus = () =>
  useAccessMutation(({ id, status }) => accessService.setUserStatus(id, status), [["shops"]]);

/** Role: details aur permissions alag APIs; jo badla wahi bhejo */
export const useSaveRole = () =>
  useAccessMutation(async ({ id, data, details, permissions }) => {
    if (!id) return accessService.createRole(data);
    let result = null;
    if (details && Object.keys(details).length) result = await accessService.updateRole(id, details);
    if (permissions) result = await accessService.setRolePermissions(id, permissions);
    return result;
  });

export const useDeleteRole = () => useAccessMutation((id) => accessService.deleteRole(id));

export const useSavePermission = () =>
  useAccessMutation(({ id, data }) => (id ? accessService.updatePermission(id, data) : accessService.createPermission(data)));

export const useDeletePermission = () => useAccessMutation((id) => accessService.deletePermission(id));
