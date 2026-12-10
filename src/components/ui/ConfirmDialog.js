"use client";

import { useState } from "react";
import Dialog from "./Dialog";
import Button from "./Button";
import { ErrorBanner } from "./States";
import { useI18n } from "@/i18n";

/**
 * "Pakka?" wala dialog. onConfirm async ho sakta hai; error aaye to dialog
 * khula rehta hai aur error dikhata hai.
 */
export default function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel, danger = false }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const close = () => {
    if (busy) return;
    setError(null);
    onClose();
  };

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={confirm} loading={busy}>
            {confirmLabel || t("common.confirm")}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm">{message}</p>
        <ErrorBanner error={error} />
      </div>
    </Dialog>
  );
}
