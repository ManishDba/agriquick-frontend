"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { openFile } from "@/lib/files";
import * as service from "../services/audit.service";

export const useAuditLogs = (params) => useQuery({ queryKey: ["audit", "list", params], queryFn: () => service.listLogs(params), placeholderData: keepPreviousData });
export const useAuditLog = (id) => useQuery({ queryKey: ["audit", "log", id], queryFn: () => service.getLog(id), select: (d) => d.log, enabled: Boolean(id) });
/** CSV (download) / PDF (naye tab mein) */
export const useExportAudit = () =>
  useMutation({ mutationFn: ({ params, format }) => openFile(() => service.exportLogs(params, format), { mode: format === "pdf" ? "print" : "download", filename: `agriquick-audit-${new Date().toISOString().slice(0, 10)}.${format}` }) });
