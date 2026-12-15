"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useAuth } from "../context/AuthProvider";
import { LOGIN_PATH } from "../config/roleRoutes";
import UserMenu from "./UserMenu";

// Header mein user menu login hone par; guest ko "Login" (login ke baad wapas isi page par)
export default function DashboardUserMenu() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <UserMenu />;
  // Guest (dukaan dekh raha): Login - wapas isi page par
  return <GuestLogin />;
}

function GuestLogin() {
  const { t } = useI18n();
  const pathname = usePathname();
  return (
    <Link
      href={`${LOGIN_PATH}?next=${encodeURIComponent(pathname || "/")}`}
      className="inline-flex items-center gap-1.5 rounded-theme bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-secondary hover:text-secondary-foreground"
    >
      <Icon name="user" size={16} />
      {t("auth.login.guestLogin")}
    </Link>
  );
}
