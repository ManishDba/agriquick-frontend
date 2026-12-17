"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { useI18n } from "@/i18n";
import { useNotify } from "@/components/ui";
import useInstall from "./useInstall";

// Profile menu ki line "App install karein" (banner band kar diya ho tab bhi yahan se). Install ho chuka -> kuch nahi.
export default function InstallMenuItem() {
  const { t } = useI18n();
  const notify = useNotify();
  const { mode, install } = useInstall();
  const [showSteps, setShowSteps] = useState(false);
  if (mode !== "prompt" && mode !== "ios") return null;

  const onClick = async () => {
    if (mode === "ios") return setShowSteps((s) => !s);
    if ((await install()) === "accepted") notify.success(t("pwa.installed"));
    return undefined;
  };

  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        aria-expanded={mode === "ios" ? showSteps : undefined}
        className="flex w-full items-center gap-2 rounded-theme px-3 py-2.5 text-sm font-semibold text-primary transition-colors duration-150 hover:bg-surface-tint"
      >
        <Icon name="download" />
        {t("pwa.install")}
      </button>
      {showSteps && (
        <p className="px-3 pb-2 text-xs text-muted">
          {t("pwa.iosStep1")} <Icon name="share" size={12} className="inline align-[-1px] text-primary" /> {t("pwa.iosStep2")}
        </p>
      )}
    </div>
  );
}
