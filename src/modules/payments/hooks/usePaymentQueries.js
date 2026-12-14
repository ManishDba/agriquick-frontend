"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { openFile } from "@/lib/files";
import * as paymentsService from "../services/payments.service";

// Payments ka server data (TanStack Query). Payment / refund se order ka paymentStatus badalta hai:
// orders aur invoices (payment status dikhate hain) ke cache bhi taaze.

export const paymentKeys = {
  config: ["payments", "config"],
  list: (params) => ["payments", "list", params],
  order: (orderId) => ["payments", "order", orderId],
};

export const usePaymentConfig = () =>
  useQuery({ queryKey: paymentKeys.config, queryFn: paymentsService.getConfig, select: (d) => d.config, staleTime: 5 * 60_000 });

export const usePayments = (params) =>
  useQuery({ queryKey: paymentKeys.list(params), queryFn: () => paymentsService.listPayments(params), placeholderData: keepPreviousData });

export const useOrderPayments = (orderId) =>
  useQuery({ queryKey: paymentKeys.order(orderId), queryFn: () => paymentsService.getOrderPayments(orderId), enabled: orderId != null });

export const useRefreshPayments = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["payments"] });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["invoices"] });
  };
};

const usePaymentMutation = (mutationFn) => {
  const refresh = useRefreshPayments();
  return useMutation({ mutationFn, onSettled: refresh });
};

export const useRecordPayment = () => usePaymentMutation(paymentsService.recordPayment);
export const useRefundPayment = () => usePaymentMutation(paymentsService.refundPayment);

/** Receipt PDF: "print" naye tab mein, "download" file */
export const useReceipt = () =>
  useMutation({ mutationFn: ({ payment, mode }) => openFile(() => paymentsService.getReceipt(payment.id), { mode, filename: `${payment.number}.pdf` }) });
