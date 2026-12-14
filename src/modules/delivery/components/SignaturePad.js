"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { useI18n } from "@/i18n";

/**
 * Customer ka signature (ungli / mouse / pen). Pointer events: touch par page scroll nahi (touch-action: none).
 * ref.toBlob() -> PNG Blob, ya khaali ho to null. onChange(hasInk).
 */
const SignaturePad = forwardRef(function SignaturePad({ label, onChange, height = 180 }, ref) {
  const { t } = useI18n();
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // Canvas ko asli pixel size par (sharp line) - mount aur chaudai badalne par (tab canvas saaf ho jaata hai)
  useEffect(() => {
    const canvas = canvasRef.current;
    let lastWidth = 0;
    const fit = () => {
      const ratio = window.devicePixelRatio || 1;
      const { width } = canvas.getBoundingClientRect();
      if (Math.round(width) === lastWidth) return;
      if (lastWidth) {
        setHasInk(false);
        onChangeRef.current?.(false);
      }
      lastWidth = Math.round(width);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const ctx = canvas.getContext("2d");
      ctx.scale(ratio, ratio);
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#141e17"; // signature hamesha safed par gehra (dark mode mein bhi PNG padhne layak)
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [height]);

  const point = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const ctx = canvasRef.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(...point(e));
  };
  const move = (e) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current.getContext("2d");
    ctx.lineTo(...point(e));
    ctx.stroke();
    if (!hasInk) {
      setHasInk(true);
      onChange?.(true);
    }
  };
  const up = () => {
    drawing.current = false;
  };
  const clear = () => {
    const canvas = canvasRef.current;
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
    onChange?.(false);
  };

  useImperativeHandle(ref, () => ({
    toBlob: () => (hasInk ? new Promise((resolve) => canvasRef.current.toBlob(resolve, "image/png")) : Promise.resolve(null)),
    clear,
  }));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{label}</span>
        <Button size="sm" variant="ghost" icon="close" onClick={clear} disabled={!hasInk}>
          {t("delivery.proof.signatureClear")}
        </Button>
      </div>
      <canvas
        ref={canvasRef}
        style={{ height, touchAction: "none" }}
        className="w-full cursor-crosshair rounded-theme border border-dashed border-border bg-white"
        role="img"
        aria-label={hasInk ? t("delivery.proof.signatureDone") : t("delivery.proof.signatureHint")}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
      />
      {!hasInk && <p className="text-xs text-muted">{t("delivery.proof.signatureHint")}</p>}
    </div>
  );
});

export default SignaturePad;
