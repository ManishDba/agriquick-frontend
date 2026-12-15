"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, dashboardFor, Spinner } from "@/modules/auth";
import { StoreHome } from "@/modules/storefront";
import { isFeatureEnabled } from "@/config/features";
import { useI18n } from "@/i18n";

// App ka home: dukaan (ui/agriquick_customer_home) - guest aur customer dono. Staff login ho to apna dashboard.
export default function Home() {
  const router = useRouter();
  const { status, user, can } = useAuth();
  const { t } = useI18n();
  const shopper = status === "unauthenticated" || (status === "authenticated" && can("cart.manage"));
  const showStore = shopper && isFeatureEnabled("cart");

  useEffect(() => {
    if (status === "loading" || showStore) return;
    router.replace(status === "authenticated" ? dashboardFor(user) : "/login");
  }, [status, user, showStore, router]);

  if (showStore) return <StoreHome />;
  return (
    <main className="flex flex-1 items-center justify-center py-24">
      <Spinner label={t("common.loading")} />
    </main>
  );
}
