"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as suppliersService from "../services/suppliers.service";

// Suppliers ka server data (TanStack Query). Kuch bhi badla -> "suppliers" cache taaza.
// (Aage purchases module bhi kharid ke baad ["suppliers"] taaza karega, taaki baaki sahi dikhe.)

export const supplierKeys = {
  all: ["suppliers"],
  list: (params) => ["suppliers", "list", params],
  detail: (id) => ["suppliers", "detail", id],
  transactions: (id, params) => ["suppliers", "transactions", id, params],
};

export const useSuppliers = (params, { enabled = true } = {}) =>
  useQuery({
    queryKey: supplierKeys.list(params),
    queryFn: () => suppliersService.listSuppliers(params),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useSupplier = (id) =>
  useQuery({
    queryKey: supplierKeys.detail(id),
    queryFn: () => suppliersService.getSupplier(id),
    enabled: id != null,
    select: (data) => data.supplier,
  });

export const useSupplierTransactions = (id, params) =>
  useQuery({
    queryKey: supplierKeys.transactions(id, params),
    queryFn: () => suppliersService.listSupplierTransactions(id, params),
    enabled: id != null,
    placeholderData: keepPreviousData,
  });

const useSupplierMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: supplierKeys.all }) });
};

/** { id?, data } -> id ho to update, warna naya supplier */
export const useSaveSupplier = () =>
  useSupplierMutation(({ id, data }) => (id ? suppliersService.updateSupplier(id, data) : suppliersService.createSupplier(data)));

export const useSetSupplierStatus = () =>
  useSupplierMutation(({ id, status }) => suppliersService.setSupplierStatus(id, status));

/** Supplier ko diya paisa: purchase orders ka baaki bhi badalta hai */
export const usePaySupplier = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => suppliersService.paySupplier(id, data),
    onSuccess: () => ["suppliers", "purchases", "dashboard", "reports"].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] })),
  });
};
