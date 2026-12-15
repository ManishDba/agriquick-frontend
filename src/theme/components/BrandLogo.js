"use client";

import { useTheme } from "../ThemeProvider";
import Icon from "@/components/ui/Icon";

// Logo + naam theme se aata hai (shop apna logo laga sakti hai).
// Default icon: hare tile par tractor (reference ka "agriculture" icon).
// inverse: gehre (hare) background par, jaise admin sidebar -> peela tile
export default function BrandLogo({ size = 36, showName = true, inverse = false, className = "" }) {
  const { theme } = useTheme();
  const { name, logoUrl } = theme.brand;

  return (
    <span className={`inline-flex min-w-0 max-w-full items-center gap-2 ${className}`}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={name} width={size} height={size} className="shrink-0 rounded-theme object-contain" />
      ) : (
        <span
          aria-hidden
          className={`flex shrink-0 items-center justify-center rounded-theme ${
            inverse ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
          }`}
          style={{ width: size, height: size }}
        >
          <Icon name="tractor" size={Math.round(size * 0.58)} />
        </span>
      )}
      {/* Lamba naam (jaise dukaan ka poora naam) chhoti screen par "..." - page chauda na ho */}
      {showName && <span className="min-w-0 truncate font-heading text-lg font-bold tracking-tight">{name}</span>}
    </span>
  );
}
