"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthProvider";
import { LOGIN_PATH, dashboardFor } from "../config/roleRoutes";
import Spinner from "./Spinner";
import { useI18n } from "@/i18n";

/**
 * Login zaroori wale pages.
 *   roles:      sirf in roles ko (optional)
 *   permission: ye permission zaroori (optional)
 *   anyPermission: inme se koi ek kaafi (optional)
 * Login nahi -> /login?next=<yahi page> (login ke baad wapas yahin). Anumati nahi -> user ka apna dashboard.
 *   allowGuest: bina login bhi khule (catalog, product, cart); login ho to baaki jaanch wahi
 */
export default function ProtectedRoute({ roles, permission, anyPermission, allowGuest = false, children }) {
  const router = useRouter();
  const { status, user, can, canAny, hasRole } = useAuth();
  const { t } = useI18n();

  const allowed = status === "authenticated" && (!roles || hasRole(...roles)) && (!permission || can(permission)) && (!anyPermission || canAny(...anyPermission));

  useEffect(() => {
    if (status === "unauthenticated" && !allowGuest) router.replace(`${LOGIN_PATH}?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    else if (status === "authenticated" && !allowed) router.replace(dashboardFor(user));
  }, [status, allowed, user, router, allowGuest]);

  if (allowGuest && status === "unauthenticated") return children;
  if (!allowed) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <Spinner label={t("common.checking")} />
      </div>
    );
  }
  return children;
}
