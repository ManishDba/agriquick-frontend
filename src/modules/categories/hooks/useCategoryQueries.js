"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as categoriesService from "../services/categories.service";

// Categories ka server data (TanStack Query). Kuch bhi badla -> poora "categories" cache taaza
// (list, ped, details: ek category badalne se doosron ke path/ginti badalte hain).

export const categoryKeys = {
  all: ["categories"],
  list: (params) => ["categories", "list", params],
  detail: (id) => ["categories", "detail", id],
  tree: (shopId) => ["categories", "tree", shopId ?? "global"],
  public: (shopId) => ["categories", "public", shopId ?? "none"],
};

export const useCategories = (params) =>
  useQuery({
    queryKey: categoryKeys.list(params),
    queryFn: () => categoriesService.listCategories(params),
    placeholderData: keepPreviousData,
  });

export const useCategory = (id) =>
  useQuery({
    queryKey: categoryKeys.detail(id),
    queryFn: () => categoriesService.getCategory(id),
    enabled: id != null,
    select: (data) => data.category,
  });

/** Parent chunne ke liye ped. shopId: platform admin kis shop ke liye bana raha hai (null = global) */
export const useCategoryTree = (shopId, { enabled = true } = {}) =>
  useQuery({
    queryKey: categoryKeys.tree(shopId),
    queryFn: () => categoriesService.getCategoryTree(shopId),
    enabled,
  });

/** Customers ke liye (storefront / products) */
export const usePublicCategories = (shopId) =>
  useQuery({
    queryKey: categoryKeys.public(shopId),
    queryFn: () => categoriesService.getPublicCategories(shopId),
    select: (data) => data.categories,
    staleTime: 5 * 60_000,
  });

const useCategoryMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  });
};

/** { id?, data } -> id ho to update, warna nayi category */
export const useSaveCategory = () =>
  useCategoryMutation(({ id, data }) =>
    id ? categoriesService.updateCategory(id, data) : categoriesService.createCategory(data)
  );

export const useSetCategoryStatus = () =>
  useCategoryMutation(({ id, status }) => categoriesService.setCategoryStatus(id, status));

export const useDeleteCategory = () => useCategoryMutation((id) => categoriesService.deleteCategory(id));

export const useUploadCategoryImage = () =>
  useCategoryMutation(({ id, file }) => categoriesService.uploadCategoryImage(id, file));

export const useRemoveCategoryImage = () => useCategoryMutation((id) => categoriesService.removeCategoryImage(id));
