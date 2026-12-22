"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthProvider";
import { LOGIN_PATH } from "../config/roleRoutes";
import ThemeToggle from "@/theme/components/ThemeToggle";
import { LanguageToggle, useI18n } from "@/i18n";
import Icon from "@/components/ui/Icon";
import { initials } from "@/lib/format";
import Spinner from "./Spinner";
import { InstallMenuItem } from "@/components/pwa";
import { SheetBackdrop, SheetHandle, sheetClass } from "@/components/mobile/Sheet";

// Header ka profile menu (Stitch design jaisa): bahar sirf avatar + naam + role.
// Click par: user ki jaankari, bhasha + theme (dono account mein save), logout.
// Band: bahar click, Esc (focus wapas button par).
export default function UserMenu() {
  const router = useRouter();
  const { t } = useI18n();
  const { user, signOut, saveThemePreference, saveLanguage } = useAuth();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const panelId = useId();
  const name = user?.name || user?.email || "";

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    panelRef.current?.querySelector("button")?.focus(); // keyboard user seedha menu mein
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const logout = async () => {
    setLeaving(true);
    await signOut();
    router.replace(LOGIN_PATH);
  };

  return (
    <div ref={wrapRef} className="relative sm:border-l sm:border-border sm:pl-3">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t("common.accountMenu", { name })}
        className="flex min-h-11 items-center gap-2 rounded-full p-1 pr-2 transition-colors duration-150 hover:bg-surface-muted md:min-h-0 md:p-0.5 md:pr-2"
      >
        <Avatar user={user} size="h-9 w-9 text-sm md:h-8 md:w-8" />
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-40 truncate text-sm font-semibold leading-tight">{name}</span>
          <span className="block max-w-40 truncate text-xs text-muted">{user?.role?.name}</span>
        </span>
        <Icon name="chevronDown" size={16} className={`text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && <SheetBackdrop onClose={() => setOpen(false)} label={t("common.close")} />}
      {open && (
        <div ref={panelRef} id={panelId} role="dialog" aria-label={t("common.accountMenu", { name })} className={`${sheetClass("sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-80")} overflow-y-auto`}>
          <SheetHandle />
          <div className="flex items-center gap-3 border-b border-border bg-surface-muted/50 p-4">
            <Avatar user={user} size="h-11 w-11 text-base" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{name}</p>
              {user?.email && user.email !== name && <p className="truncate text-xs text-muted">{user.email}</p>}
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-full bg-surface-tint px-2 py-0.5 font-semibold text-primary">{user?.role?.name}</span>
                {user?.shop?.name && (
                  <span className="flex min-w-0 items-center gap-1 text-muted">
                    <Icon name="store" size={12} />
                    <span className="truncate">{user.shop.name}</span>
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="space-y-4 p-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("common.language")}</p>
              <LanguageToggle onChange={saveLanguage} className="flex w-full [&>button]:flex-1" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("common.theme")}</p>
              <ThemeToggle onChange={saveThemePreference} alwaysLabel className="flex w-full [&>button]:flex-1 [&>button]:justify-center" />
            </div>
          </div>

          <div className="border-t border-border p-2">
            <InstallMenuItem />
            <button
              type="button"
              onClick={logout}
              disabled={leaving}
              className="flex min-h-12 w-full items-center gap-2 rounded-theme px-3 py-2.5 text-sm font-semibold text-danger sm:min-h-0 transition-colors duration-150 hover:bg-danger-container disabled:opacity-60"
            >
              {leaving ? <Spinner /> : <Icon name="logout" />}
              {t("common.logout")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Avatar({ user, size }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground ${size}`}>
      {initials(user?.name, user?.email)}
    </span>
  );
}
