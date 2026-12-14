"use client";

import { Fragment } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { applyServerModules } from "@/config/features";

// Server par abhi kaunse modules chalu (super admin ka switch) -> features par lagao. List badle to app ek baar
// dobara render (key) taaki menu / pages naye switch ke hisaab se. Har minute aur tab par lautne par taaza.
export const SERVER_MODULES_KEY = ["server-modules"];

export default function ServerModules({ children }) {
  const query = useQuery({ queryKey: SERVER_MODULES_KEY, queryFn: () => api.get("/modules"), select: (d) => d.modules, staleTime: 60_000, refetchInterval: 60_000, retry: false });
  const list = query.data;
  if (list) applyServerModules(list); // idempotent: wahi list -> wahi switch
  const version = list ? list.slice().sort().join(",") : "env";
  return <Fragment key={version}>{children}</Fragment>;
}
