"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthProvider";
import { LOGIN_PATH } from "../config/roleRoutes";
import ThemeToggle from "@/theme/components/ThemeToggle";
import { LanguageToggle, useI18n } from "@/i18n";
import Spinner from "./Spinner";

// Header ka hissa: bhasha + theme (dono account mein save), user info, logout
export default function UserMenu() {
  const router = useRouter();
  const { t } = useI18n();
  const { user, signOut, saveThemePreference, saveLanguage } = useAuth();
  const [leaving, setLeaving] = useState(false);

  const logout = async () => {
    setLeaving(true);
    await signOut();
    router.replace(LOGIN_PATH);
  };

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <LanguageToggle onChange={saveLanguage} />
      <ThemeToggle compact onChange={saveThemePreference} />
      <div className="hidden text-right text-sm lg:block">
        <p className="font-semibold leading-tight">{user?.name || user?.email}</p>
        <p className="text-xs text-muted">{user?.role?.name}</p>
      </div>
      <button
        type="button"
        onClick={logout}
        disabled={leaving}
        className="rounded-theme border border-border px-3 py-2 text-sm font-semibold transition-colors duration-150 hover:border-danger hover:text-danger disabled:opacity-60"
      >
        {leaving ? <Spinner /> : t("common.logout")}
      </button>
    </div>
  );
}
