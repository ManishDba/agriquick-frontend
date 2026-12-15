"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthProvider";
import { homeFor, safeNextPath } from "../config/roleRoutes";
import { isFeatureEnabled } from "@/config/features";
import { useI18n } from "@/i18n";
import AuthShell from "./AuthShell";
import LoginCard from "./LoginCard";
import DevQuickLogin from "./DevQuickLogin";
import Spinner from "./Spinner";

// Login page: OTP card -> verify -> role ke dashboard par
export default function LoginFlow() {
  const router = useRouter();
  const { t } = useI18n();
  const { status, user, signIn } = useAuth();

  // Pehle se login hai (ya abhi hua) -> jis page se login par aaye (?next=, jaise checkout);
  // warna customer -> dukaan, admin / super admin -> apna dashboard
  useEffect(() => {
    if (status !== "authenticated") return;
    const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    router.replace(next || homeFor(user, { shopEnabled: isFeatureEnabled("cart") }));
  }, [status, user, router]);

  return (
    <AuthShell>
      {status === "unauthenticated" ? (
        <>
          <LoginCard onVerified={signIn} />
          <DevQuickLogin onSignedIn={signIn} />
        </>
      ) : (
        <Spinner label={status === "authenticated" ? t("auth.login.redirecting") : t("common.loading")} />
      )}
    </AuthShell>
  );
}
