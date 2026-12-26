"use client";

import { useEffect, useState } from "react";

/** Text ka QR (SVG). Library sirf QR dikhane par download hoti hai. Hamesha safed par kaala: dark mode mein bhi scan ho. */
export default function QrCode({ text, label, className = "h-44 w-44" }) {
  const [qr, setQr] = useState(null);
  useEffect(() => {
    let alive = true;
    import("@zxing/library").then((z) => {
      const m = z.QRCodeEncoder.encode(text, z.QRCodeDecoderErrorCorrectionLevel.M).getMatrix();
      let path = "";
      for (let y = 0; y < m.getHeight(); y += 1) for (let x = 0; x < m.getWidth(); x += 1) if (m.get(x, y) === 1) path += `M${x} ${y}h1v1h-1z`;
      if (alive) setQr({ path, size: m.getWidth() });
    });
    return () => {
      alive = false;
    };
  }, [text]);
  if (!qr) return <span className={`block animate-pulse rounded-theme bg-surface-muted ${className}`} />;
  return (
    <svg role="img" aria-label={label} viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`} shapeRendering="crispEdges" className={`rounded-theme border border-border bg-white ${className}`}>
      <path d={qr.path} fill="#000" />
    </svg>
  );
}
