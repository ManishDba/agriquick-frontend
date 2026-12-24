"use client";

import { useTheme } from "../ThemeProvider";

/** Logo: shop ka upload kiya (src) ya app ka apna. Hare header / dark mode par logo dab jaata hai -> safed gol tile (globals.css .aq-logo). */
export function AppLogo({ src = null, alt = "", size = 36, inverse = false, className = "" }) {
  return (
    <span data-tile={inverse || undefined} className={`aq-logo ${className}`} style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src || "/brand/logo.png"} alt={alt} width={size} height={size} />
    </span>
  );
}

/**
 * Naam do rang mein (design): "AgriQuick" -> Agri + Quick; kai shabd -> aakhri shabd rang mein
 * ("Bala Ji Seva Kendra" -> ... + Kendra); ek shabd -> poora ek rang.
 */
export const splitBrandName = (name = "") => {
  const text = String(name).trim();
  const camel = /^([A-Z][a-z]+)([A-Z][A-Za-z]*)$/.exec(text);
  if (camel) return [camel[1], camel[2]];
  const at = text.lastIndexOf(" ");
  return at > 0 ? [text.slice(0, at + 1), text.slice(at + 1)] : [text, ""];
};

// Logo + naam theme se aata hai (shop apna logo laga sakti hai).
// Shop ka logo na ho to AgriQuick ka logo (AppLogo).
// Naam ka doosra hissa: hare par peela (accent), safed par hara (primary).
// stacked (phone header): logo + naam ek line mein, beech mein. Naam band (Settings > Theme) ya khaali -> sirf logo.
export default function BrandLogo({ size = 36, showName = true, inverse = false, stacked = false, className = "" }) {
  const { theme } = useTheme();
  const { name, logoUrl } = theme.brand;
  const nameOn = showName && theme.brand.showName !== false && Boolean(name);
  const [first, second] = splitBrandName(name);

  // Hare (inverse) background par naam ke rang: admin ke (Settings > Theme), warna safed + accent
  const firstStyle = inverse && theme.brand.nameColor ? { color: theme.brand.nameColor } : undefined;
  const secondStyle = inverse && theme.brand.nameAccent ? { color: theme.brand.nameAccent } : undefined;

  if (stacked) {
    // Phone header (design): ek line mein logo + bada do-rang naam; naam band / khaali -> sirf logo
    return (
      <span className={`inline-flex min-w-0 max-w-full items-center gap-2 ${className}`}>
        <AppLogo src={logoUrl} alt={nameOn ? "" : name} size={nameOn ? size + 4 : size + 8} inverse={inverse} />
        {nameOn && (
          <span className="min-w-0 truncate font-heading text-[clamp(1rem,5.2vw,1.5rem)] font-extrabold tracking-tight" title={name} style={firstStyle}>
            {first}
            {second && (
              <span className={inverse ? "text-accent" : "text-primary"} style={secondStyle}>
                {second}
              </span>
            )}
          </span>
        )}
      </span>
    );
  }

  return (
    <span className={`inline-flex min-w-0 max-w-full items-center gap-2 ${className}`}>
      <AppLogo src={logoUrl} alt={nameOn ? "" : name} size={size} inverse={inverse} />
      {/* Lamba naam (jaise dukaan ka poora naam) chhoti screen par "..." - page chauda na ho */}
      {nameOn && (
        <span className="min-w-0 truncate font-heading text-lg font-bold tracking-tight" title={name} style={firstStyle}>
          {first}
          {second && (
            <span className={inverse ? "text-accent" : "text-primary"} style={secondStyle}>
              {second}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
