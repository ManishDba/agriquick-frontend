"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { useI18n } from "@/i18n";
import { useAuth } from "../context/AuthProvider";
import { LOGIN_PATH } from "../config/roleRoutes";
import Spinner from "./Spinner";

/** Laal "Log out" button (header ka menu, phone ka menu, profile): session band -> login page */
export default function LogoutButton({ className = "" }) {
  const router = useRouter();
  const { t } = useI18n();
  const { signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const logout = async () => {
    setLeaving(true);
    await signOut();
    router.replace(LOGIN_PATH);
  };
  return (
    <button
      type="button"
      onClick={logout}
      disabled={leaving}
      className={`flex min-h-11 touch-manipulation items-center gap-2 whitespace-nowrap rounded-theme px-3 py-2.5 text-sm font-semibold text-danger transition-colors duration-150 hover:bg-danger-container disabled:opacity-60 ${className}`}
    >
      {leaving ? <Spinner /> : <Icon name="logout" />}
      {t("common.logout")}
    </button>
  );
}
