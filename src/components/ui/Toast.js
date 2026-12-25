"use client";

import { useCallback, useMemo } from "react";
import { Toaster, toast } from "sonner";
import { useTheme } from "@/theme/ThemeProvider";
import { useI18n } from "@/i18n";

// Toast (chhote popup sandesh) - library: sonner. Modules seedha sonner nahi,
// yahan se lete hain (library badalni pade to sirf ye file).

/** App mein ek baar (providers). Theme ke saath light/dark. */
export function AppToaster() {
  const { resolvedMode } = useTheme();
  return (
    <Toaster
      theme={resolvedMode}
      position="bottom-right"
      // Mobile par neeche tab bar (~64px) hai: toast uske upar dikhe
      mobileOffset={{ bottom: "calc(80px + var(--aq-cart-bar, 0px) + env(safe-area-inset-bottom))" }}
      richColors
      closeButton
      duration={4000}
      toastOptions={{ className: "font-sans" }}
    />
  );
}

/**
 * const notify = useNotify();
 * notify.success(t("...saved"));   notify.error(err)  -> backend error code Hindi/English mein
 */
export function useNotify() {
  const { tError } = useI18n();
  const success = useCallback((message) => toast.success(message), []);
  const error = useCallback((err) => toast.error(typeof err === "string" ? err : tError(err)), [tError]);
  return useMemo(() => ({ success, error }), [success, error]);
}
