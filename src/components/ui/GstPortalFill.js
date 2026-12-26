"use client";

import { useState } from "react";
import { useI18n } from "@/i18n";
import { GST_PORTAL_URL, parseGstPortal } from "@/lib/gst";
import Button from "./Button";
import { TextAreaField } from "./Field";
import Icon from "./Icon";

/**
 * GST portal (free) se form bharna: portal kholo -> captcha + copy -> yahan paste -> khaali box bhar jaate hain.
 *   gst = form ka GST number ; onFill(data) -> kitne box bhare (jo pehle se bhare hon wo nahi badalte)
 */
export default function GstPortalFill({ gst, onFill }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState(null); // { tone, message }

  const read = (value) => {
    setText(value);
    if (!value.trim()) return setResult(null);
    const data = parseGstPortal(value);
    if (!data) return setResult({ tone: "danger", message: t("common.gstFill.notFound") });
    if (gst && data.gstNumber && gst !== data.gstNumber) return setResult({ tone: "danger", message: t("common.gstFill.mismatch", { gst: data.gstNumber }) });
    const count = onFill(data);
    setText("");
    const active = !data.status || /^active/i.test(data.status);
    const message = count ? t("common.gstFill.filled", { name: data.name, count }) : t("common.gstFill.nothing", { name: data.name });
    setResult({ tone: active ? "success" : "danger", message: active ? message : `${message} ${t("common.gstFill.inactive", { status: data.status })}` });
  };

  return (
    <section className="rounded-theme border border-border bg-surface-tint/50">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold text-primary">
        <Icon name="receipt" size={16} />
        <span className="flex-1">{t("common.gstFill.title")}</span>
        <Icon name="chevronRight" size={16} className={`transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      {open && (
        <div className="space-y-4 px-3 pb-3">
          <ol className="list-decimal space-y-1 pl-5 text-xs text-muted">
            {["step1", "step2", "step3"].map((s) => (
              <li key={s}>{t(`common.gstFill.${s}`)}</li>
            ))}
          </ol>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              if (gst) navigator.clipboard?.writeText(gst).catch(() => {}); // portal par seedha paste
              window.open(GST_PORTAL_URL, "_blank", "noopener,noreferrer");
            }}
          >
            {t(gst ? "common.gstFill.openCopied" : "common.gstFill.open")}
          </Button>
          <TextAreaField label={t("common.gstFill.paste")} rows={2} value={text} onChange={(e) => read(e.target.value)} hint={t("common.gstFill.private")} />
          {result && (
            <p role="status" className={`rounded-theme px-3 py-2 text-sm font-semibold ${result.tone === "success" ? "bg-success-container text-success" : "bg-danger-container text-danger"}`}>
              {result.message}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
