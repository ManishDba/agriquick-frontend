"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import Dialog from "@/components/ui/Dialog";
import { useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import useInstall from "./useInstall";

// Header (cart ke paas): "App install" (jab browser de / iPhone par kadam) + "App share" (WhatsApp wagairah).
// Share: phone ka share sheet (navigator.share), na ho to link copy.
export default function AppActions() {
  const { t } = useI18n();
  const notify = useNotify();
  const { mode, install } = useInstall();
  const [iosHelp, setIosHelp] = useState(false);
  const canInstall = mode === "prompt" || mode === "ios";

  const onInstall = async () => {
    if (mode === "ios") return setIosHelp(true);
    if ((await install()) === "accepted") notify.success(t("pwa.installed"));
    return undefined;
  };

  const onShare = async () => {
    const url = `${window.location.origin}/`;
    const data = { title: "AgriQuick", text: t("pwa.shareText"), url };
    try {
      if (navigator.share) return await navigator.share(data);
      await navigator.clipboard.writeText(`${data.text} ${url}`);
      notify.success(t("pwa.linkCopied"));
    } catch (err) {
      if (err?.name !== "AbortError") notify.error(t("pwa.shareFailed")); // user ne khud band kiya -> chup
    }
    return undefined;
  };

  const iconBtn = "inline-flex h-11 items-center justify-center gap-1.5 rounded-theme border border-border px-2.5 md:h-9 text-sm font-semibold transition-colors hover:bg-surface-tint";
  return (
    <>
      {canInstall && (
        <button type="button" onClick={onInstall} aria-label={t("pwa.install")} title={t("pwa.install")} className={`${iconBtn} border-primary text-primary`}>
          <Icon name="download" size={18} />
          <span className="hidden xl:inline">{t("pwa.install")}</span>
        </button>
      )}
      <button type="button" onClick={onShare} aria-label={t("pwa.share")} title={t("pwa.share")} className={`${iconBtn} text-muted hover:text-text`}>
        <Icon name="share" size={18} />
      </button>
      <Dialog open={iosHelp} onClose={() => setIosHelp(false)} title={t("pwa.title")} size="sm">
        <p className="text-sm">
          {t("pwa.iosStep1")} <Icon name="share" size={14} className="inline align-[-2px] text-primary" /> {t("pwa.iosStep2")}
        </p>
      </Dialog>
    </>
  );
}
