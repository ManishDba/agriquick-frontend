"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthProvider";
import { dashboardFor } from "../config/roleRoutes";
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

  // Pehle se login hai (ya abhi hua) -> dashboard
  useEffect(() => {
    if (status === "authenticated") router.replace(dashboardFor(user));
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
