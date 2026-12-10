"use client";

import { useEffect, useRef } from "react";
import Icon from "./Icon";
import { useI18n } from "@/i18n";

/**
 * Modal (browser ka native <dialog>): focus andar rehta hai, Esc se band,
 * bahar click se band. Mobile par neeche se poori chaudai mein.
 *   <Dialog open={open} onClose={...} title="..." footer={<Button/>}>...</Dialog>
 */
export default function Dialog({ open, onClose, title, description, children, footer, size = "md" }) {
  const ref = useRef(null);
  const { t } = useI18n();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const width = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" }[size];

  return (
    <dialog
      ref={ref}
      aria-labelledby="aq-dialog-title"
      onCancel={(e) => {
        e.preventDefault(); // Esc: state se band karo, taaki React aur dialog saath rahen
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // backdrop click
      }}
      className={`mt-auto mb-0 w-full max-w-none rounded-t-card bg-surface p-0 text-text shadow-raised backdrop:bg-black/50 sm:m-auto sm:w-[calc(100%-2rem)] sm:rounded-card ${width}`}
    >
      {open && (
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
            <div>
              <h2 id="aq-dialog-title" className="font-heading text-lg font-semibold">
                {title}
              </h2>
              {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close")}
              className="rounded-theme p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-text"
            >
              <Icon name="close" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && (
            <footer className="flex flex-col-reverse gap-2 border-t border-border px-5 py-3 sm:flex-row sm:justify-end">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
