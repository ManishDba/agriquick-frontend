"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { useI18n } from "@/i18n";
import { useNotify } from "@/components/ui";
import useInstall from "./useInstall";
import { bannerDismissed, dismissBanner } from "./installStore";

// Mobile / tablet: neeche chhota patta "AgriQuick app install karein" (tab bar ke upar).
// Android: asli install dialog. iPhone: Share -> "Add to Home Screen" ke kadam. "Abhi nahi" -> 14 din chup.
export default function InstallBanner() {
  const { t } = useI18n();
  const notify = useNotify();
  const { mode, install } = useInstall();
  const [hidden, setHidden] = useState(false);
  if (hidden || (mode !== "prompt" && mode !== "ios") || bannerDismissed()) return null;

  const close = () => {
    dismissBanner();
    setHidden(true);
  };
  const onInstall = async () => {
    if ((await install()) === "accepted") notify.success(t("pwa.installed"));
    else close();
  };

  return (
    <aside
      aria-label={t("pwa.title")}
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 rounded-card border border-border bg-surface p-3 shadow-raised sm:inset-x-auto sm:right-4 sm:w-96 lg:hidden"
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={44} height={44} className="shrink-0 rounded-theme" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t("pwa.title")}</p>
          {mode === "ios" ? (
            <p className="mt-0.5 text-sm text-muted">
              {t("pwa.iosStep1")} <Icon name="share" size={14} className="inline align-[-2px] text-primary" /> {t("pwa.iosStep2")}
            </p>
          ) : (
            <p className="mt-0.5 text-sm text-muted">{t("pwa.hint")}</p>
          )}
        </div>
        <button type="button" onClick={close} aria-label={t("pwa.notNow")} className="-m-1 shrink-0 rounded-theme p-1.5 text-muted hover:bg-surface-muted">
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={close} className="min-h-10 rounded-theme px-3 text-sm font-semibold text-muted hover:bg-surface-muted">
          {mode === "ios" ? t("pwa.gotIt") : t("pwa.notNow")}
        </button>
        {mode === "prompt" && (
          <button type="button" onClick={onInstall} className="inline-flex min-h-10 items-center gap-1.5 rounded-theme bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-secondary">
            <Icon name="download" size={16} />
            {t("pwa.install")}
          </button>
        )}
      </div>
    </aside>
  );
}
