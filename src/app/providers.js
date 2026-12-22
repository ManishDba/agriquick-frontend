"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import ThemeProvider from "@/theme/ThemeProvider";
import { I18nProvider } from "@/i18n";
import { AuthProvider } from "@/modules/auth";
import { AppToaster } from "@/components/ui/Toast";
import { ThemeSync } from "@/modules/theme";
import { makeQueryClient } from "@/lib/queryClient";
import ServerModules from "@/components/ServerModules";
import { PwaSetup } from "@/components/pwa";

// Poore app ke providers (client side). Theme aur bhasha pehle, kyunki
// auth login user ki saved theme/bhasha lagata hai.
// TanStack Query: API data ka cache. Toaster: chhote popup sandesh.
// ThemeSync: admin ki theme (platform/shop) backend se laakar ThemeProvider ko deta hai.
export default function Providers({ children }) {
  const [queryClient] = useState(makeQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            <ThemeSync />
            <ServerModules>{children}</ServerModules>
            <PwaSetup />
          </AuthProvider>
          <AppToaster />
        </I18nProvider>
      </ThemeProvider>
      {/* Sirf development mein dikhta hai (production build mein apne aap hat jata hai) */}
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-right" />
    </QueryClientProvider>
  );
}
