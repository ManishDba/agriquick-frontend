"use client";

import { Fragment } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { applyServerModules } from "@/config/features";
import { useAuth } from "@/modules/auth";

// Server par abhi kaunse modules chalu (super admin ka switch + is user ki shop ko diye hue) -> features par lagao. List badle to app ek baar
// dobara render (key) taaki menu / pages naye switch ke hisaab se. Har minute aur tab par lautne par taaza.
export const SERVER_MODULES_KEY = ["server-modules"];

export default function ServerModules({ children }) {
  const { status, user } = useAuth();
  // Login / logout par nayi list (doosri shop = doosre modules); aane tak pichhli
  const query = useQuery({ queryKey: [...SERVER_MODULES_KEY, user?.id ?? "guest"], enabled: status !== "loading", placeholderData: keepPreviousData, queryFn: () => api.get("/modules"), staleTime: 60_000, refetchInterval: 60_000, retry: false });
  const list = query.data?.modules;
  const hidden = query.data?.hidden || []; // grahak ke app mein chhupi cheezein
  if (list) applyServerModules(list, hidden); // idempotent: wahi list -> wahi switch
  const version = list ? [...list.slice().sort(), "-", ...hidden].join(",") : "env";
  return <Fragment key={version}>{children}</Fragment>;
}
