"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { openFile } from "@/lib/files";
import * as paymentsService from "../services/payments.service";

// Payments ka server data (TanStack Query). Payment / refund se order ka paymentStatus badalta hai:
// orders aur invoices (payment status dikhate hain) ke cache bhi taaze.

export const paymentKeys = {
  config: (shopId) => ["payments", "config", shopId ?? "mine"],
  shopSettings: (shopId) => ["payments", "shop-settings", shopId],
  list: (params) => ["payments", "list", params],
  order: (orderId) => ["payments", "order", orderId],
};

/** Shop ke tareeke (checkout: cod / online / UPI; dukaan: counterMethods). shopId na ho to apni / site ki shop */
export const usePaymentConfig = (shopId) => useQuery({ queryKey: paymentKeys.config(shopId), queryFn: () => paymentsService.getConfig(shopId), select: (d) => d.config, staleTime: 60_000 });

/** Super Admin: shop ki payment settings */
export const useShopPaymentSettings = (shopId) => useQuery({ queryKey: paymentKeys.shopSettings(shopId), queryFn: () => paymentsService.getShopSettings(shopId), enabled: shopId != null });

export const useSaveShopPaymentSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: paymentsService.saveShopSettings,
    onSuccess: (data, vars) => {
      queryClient.setQueryData(paymentKeys.shopSettings(vars.shopId), data);
      queryClient.invalidateQueries({ queryKey: ["payments", "config"] });
    },
  });
};

export const useTestShopGateway = () => useMutation({ mutationFn: (vars) => paymentsService.testShopGateway(vars).then((d) => d.result) });

export const usePayments = (params) => useQuery({ queryKey: paymentKeys.list(params), queryFn: () => paymentsService.listPayments(params), placeholderData: keepPreviousData });

export const useOrderPayments = (orderId) => useQuery({ queryKey: paymentKeys.order(orderId), queryFn: () => paymentsService.getOrderPayments(orderId), enabled: orderId != null });

export const useRefreshPayments = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["payments"] });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["invoices"] });
    // baaki paisa yahan bhi dikhta hai
    queryClient.invalidateQueries({ queryKey: ["khata"] });
    queryClient.invalidateQueries({ queryKey: ["collections"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };
};

const usePaymentMutation = (mutationFn) => {
  const refresh = useRefreshPayments();
  return useMutation({ mutationFn, onSettled: refresh });
};

export const useRecordPayment = () => usePaymentMutation(paymentsService.recordPayment);
export const useRefundPayment = () => usePaymentMutation(paymentsService.refundPayment);

/** Receipt PDF: "print" naye tab mein, "download" file */
export const useReceipt = () => useMutation({ mutationFn: ({ payment, mode }) => openFile(() => paymentsService.getReceipt(payment.id), { mode, filename: `${payment.number}.pdf` }) });

/** Shop ke khate + chuni tareekh ka account-wise hisaab */
export const usePaymentAccounts = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: ["payments", "accounts", params], queryFn: () => paymentsService.listAccounts(params), placeholderData: keepPreviousData, enabled });

const useAccountChange = (fn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments", "accounts"] });
      queryClient.invalidateQueries({ queryKey: ["payments", "config"] });
      queryClient.invalidateQueries({ queryKey: ["payments", "order"] });
    },
  });
};
export const useSaveAccount = () => useAccountChange((vars) => (vars.id ? paymentsService.updateAccount(vars) : paymentsService.createAccount(vars)));
export const useRemoveAccount = () => useAccountChange(paymentsService.removeAccount);
