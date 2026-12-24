"use client";

import { Button, Dialog, Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useBarcodeCamera } from "../hooks/useBarcodeCamera";

/**
 * Camera se lagataar scan: har naya barcode onCode(code). Dialog khula rehta hai taaki ek ke baad ek product aaye.
 *   last = pichhle scan ka nateeja { ok, text, action? } (toast is dialog ke peeche chhup jaate hain, isliye yahin)
 */
export default function CameraScanner({ onCode, last, summary, onClose }) {
  const { t } = useI18n();
  return (
    <Dialog
      open
      onClose={onClose}
      title={t("pos.camera.title")}
      description={t("pos.camera.hint")}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="min-w-0 truncate text-sm font-semibold tabular-nums">{summary}</span>
          <Button size="bar" icon="cart" onClick={onClose}>
            {t("pos.camera.done")}
          </Button>
        </div>
      }
    >
      <Viewfinder onCode={onCode} last={last} onClose={onClose} />
    </Dialog>
  );
}

function Viewfinder({ onCode, last, onClose }) {
  const { t } = useI18n();
  const { videoRef, status, retry, torch, toggleTorch } = useBarcodeCamera(onCode);
  const problem = !["starting", "ready"].includes(status);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-card bg-black">
        {/* playsInline: iPhone par video poori screen na le */}
        <video ref={videoRef} muted playsInline aria-label={t("pos.camera.title")} className={`h-full w-full object-cover ${status === "ready" ? "" : "opacity-0"}`} />
        {status === "ready" && (
          <span aria-hidden className="pointer-events-none absolute inset-x-6 top-1/2 h-28 -translate-y-1/2 rounded-card border-4 border-white/90">
            <span className="absolute inset-x-2 top-1/2 h-0.5 bg-danger" />
          </span>
        )}
        {status === "starting" && <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-white">{t("pos.camera.starting")}</p>}
        {problem && (
          <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-muted px-5 text-center">
            <Icon name={status === "denied" ? "lock" : "alert"} size={28} className="text-danger" />
            <p className="font-semibold">{t(`pos.camera.problem.${status}.title`)}</p>
            <p className="text-sm text-muted">{t(`pos.camera.problem.${status}.help`)}</p>
          </div>
        )}
        {status === "ready" && torch.available && (
          <button
            type="button"
            onClick={toggleTorch}
            aria-pressed={torch.on}
            aria-label={t("pos.camera.torch")}
            className={`absolute right-3 top-3 flex h-12 w-12 items-center justify-center rounded-full ${torch.on ? "bg-accent text-accent-foreground" : "bg-black/60 text-white"}`}
          >
            <Icon name="torch" size={22} />
          </button>
        )}
      </div>
      {problem && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" icon="search" onClick={onClose}>
            {t("pos.camera.useSearch")}
          </Button>
          {status !== "insecure" && (
            <Button icon="refresh" onClick={retry}>
              {t("common.retry")}
            </Button>
          )}
        </div>
      )}
      <div aria-live="assertive" className="min-h-14">
        {last && (
          <div key={last.id} className={`flex min-h-14 items-center justify-between gap-3 rounded-theme px-4 py-2 text-sm font-semibold ${last.ok ? "bg-success-container text-success" : "bg-danger-container text-danger"}`}>
            <span className="flex min-w-0 items-center gap-2">
              <Icon name={last.ok ? "badgeCheck" : "alert"} />
              <span className="min-w-0 break-words">{last.text}</span>
            </span>
            {last.action && (
              <Button size="sm" variant="secondary" onClick={last.action.run}>
                {last.action.label}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
