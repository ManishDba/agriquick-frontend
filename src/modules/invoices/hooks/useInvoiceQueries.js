"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { openFile } from "@/lib/files";
import * as invoicesService from "../services/invoices.service";

// Invoices ka server data (TanStack Query) + PDF kholna / download.

export const invoiceKeys = {
  list: (params) => ["invoices", "list", params],
  detail: (id) => ["invoices", "detail", id],
  byOrder: (orderId) => ["invoices", "order", orderId],
};

export const useInvoices = (params) =>
  useQuery({ queryKey: invoiceKeys.list(params), queryFn: () => invoicesService.listInvoices(params), placeholderData: keepPreviousData });

export const useInvoice = (id) =>
  useQuery({ queryKey: invoiceKeys.detail(id), queryFn: () => invoicesService.getInvoice(id), enabled: id != null, select: (d) => d.invoice });

/** Order ka bill (na ho to null, galti nahi: PENDING order ka bill hota hi nahi) */
export const useOrderInvoice = (orderId, { enabled = true } = {}) =>
  useQuery({
    queryKey: invoiceKeys.byOrder(orderId),
    queryFn: () =>
      invoicesService.getOrderInvoice(orderId).catch((err) => {
        if (err.code === "INVOICE_NOT_FOUND") return { invoice: null };
        throw err;
      }),
    select: (d) => d.invoice,
    enabled: enabled && orderId != null,
  });

export const useGenerateInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: invoicesService.generateInvoice,
    onSuccess: (data) => {
      queryClient.setQueryData(invoiceKeys.detail(data.invoice.id), data);
      queryClient.setQueryData(invoiceKeys.byOrder(data.invoice.order.id), data);
      queryClient.invalidateQueries({ queryKey: ["invoices", "list"] });
    },
  });
};

/** PDF: "print" -> naye tab mein, "download" -> file (lib/files) */
export const useInvoicePdf = () =>
  useMutation({
    mutationFn: ({ invoice, mode }) =>
      openFile(() => invoicesService.getInvoicePdf(invoice.id), { mode, filename: `${invoice.invoiceNumber.replace(/\//g, "-")}.pdf` }),
  });
