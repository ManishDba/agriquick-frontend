"use client";

import { useTheme } from "../ThemeProvider";
import Icon from "@/components/ui/Icon";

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
// Default icon: patti (sprout). Safed par: hare tile mein; hare (inverse) background par: bina tile, peeli patti.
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
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={name} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: nameOn ? size : size + 8, height: nameOn ? size : size + 8 }} />
        ) : (
          <Icon name="sprout" size={size} strokeWidth={2.4} className={inverse ? "text-accent" : "text-primary"} />
        )}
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
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={name} width={size} height={size} className="shrink-0 rounded-theme object-contain" />
      ) : (
        <span
          aria-hidden
          className={`flex shrink-0 items-center justify-center rounded-theme ${inverse ? "text-accent" : "bg-primary text-primary-foreground"}`}
          style={{ width: size, height: size }}
        >
          <Icon name="sprout" size={Math.round(size * (inverse ? 0.82 : 0.58))} strokeWidth={inverse ? 2.4 : 2} />
        </span>
      )}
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
