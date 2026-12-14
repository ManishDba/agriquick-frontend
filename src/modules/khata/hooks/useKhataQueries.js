"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { openFile } from "@/lib/files";
import * as khataService from "../services/khata.service";

// Khata ka server data (TanStack Query). Har entry ke baad: khata, dashboard, ledger sab taaze
// (balance backend entries se nikalta hai: yahan kuch jodna-ghatana nahi).

export const khataKeys = {
  all: ["khata"],
  summary: (params) => ["khata", "summary", params],
  list: (params) => ["khata", "list", params],
  account: (id) => ["khata", "account", id],
  entries: (id, params) => ["khata", "entries", id, params],
};

/** Khata kholne ka dropdown: shop ke app customers (khoj) */
export const useKhataCustomers = (params, { enabled = true } = {}) =>
  useQuery({
    queryKey: ["khata", "customers", params],
    queryFn: () => khataService.searchCustomers(params),
    select: (d) => d.customers,
    placeholderData: keepPreviousData,
    enabled,
  });

export const useKhataSummary = (params) => useQuery({ queryKey: khataKeys.summary(params), queryFn: () => khataService.getSummary(params), select: (d) => d.summary });

export const useKhataAccounts = (params) =>
  useQuery({ queryKey: khataKeys.list(params), queryFn: () => khataService.listAccounts(params), placeholderData: keepPreviousData });

export const useKhataAccount = (id) =>
  useQuery({ queryKey: khataKeys.account(id), queryFn: () => khataService.getAccount(id), enabled: id != null, select: (d) => d.account });

export const useKhataEntries = (id, params) =>
  useQuery({ queryKey: khataKeys.entries(id, params), queryFn: () => khataService.listEntries(id, params), enabled: id != null, placeholderData: keepPreviousData });

const useKhataMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => queryClient.invalidateQueries({ queryKey: khataKeys.all }) });
};

/** { id?, data } -> id ho to badlo, warna naya khata */
export const useSaveKhataAccount = () => useKhataMutation(({ id, data }) => (id ? khataService.updateAccount(id, data) : khataService.createAccount(data)));
export const useAddKhataEntry = () => useKhataMutation(({ accountId, data }) => khataService.addEntry(accountId, data));
export const useReverseKhataEntry = () => useKhataMutation(({ entryId, reason }) => khataService.reverseEntry(entryId, { reason }));

/** Statement PDF: "print" naye tab mein, "download" file */
export const useKhataStatement = () =>
  useMutation({
    mutationFn: ({ account, from, to, mode }) =>
      openFile(() => khataService.getStatement(account.id, { from, to }), { mode, filename: `khata-${account.name.replace(/[^\w-]+/g, "-")}.pdf` }),
  });
