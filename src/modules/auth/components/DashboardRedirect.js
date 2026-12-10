"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthProvider";
import { dashboardFor, DEFAULT_DASHBOARD } from "../config/roleRoutes";
import ProtectedRoute from "./ProtectedRoute";
import AccountSummary from "./AccountSummary";

// Login user ko uske role ke dashboard par bhejo. Jis role ka alag dashboard
// config mein nahi hai, wo yahi generic dashboard dekhta hai.
function RoleRedirect() {
  const router = useRouter();
  const { user } = useAuth();
  const target = dashboardFor(user);

  useEffect(() => {
    if (target !== DEFAULT_DASHBOARD) router.replace(target);
  }, [target, router]);

  if (target !== DEFAULT_DASHBOARD) return null;
  return <AccountSummary titleKey="auth.dashboard.generic.title" />;
}

export default function DashboardRedirect() {
  return (
    <ProtectedRoute>
      <RoleRedirect />
    </ProtectedRoute>
  );
}
