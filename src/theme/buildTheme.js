import { defaultTheme, COLOR_VARS } from "./theme.defaults";
import { FONT_OPTIONS, CONTENT_WIDTHS } from "./theme.options";
import { mix, readableOn, isHex } from "./color";

// Backend se aayi theme (sirf badli hui values) -> poori theme (saare rang, fonts, layout).
//   default (design system) <- platform <- shop   (merge backend karta hai)
// Admin sirf primary/secondary/accent chunta hai; baaki shade yahin bante hain.

const WHITE = "#ffffff";
const BLACK = "#000000";

/** Ek mode (light/dark) ka poora palette */
const buildPalette = (mode, overrides, sidebarStyle) => {
  const base = defaultTheme.colors[mode];
  const own = overrides.colors?.[mode] || {};
  const lightOwn = overrides.colors?.light || {};
  const isDark = mode === "dark";

  // Dark ke rang na diye hon par light wale badle hon: unhi ka halka roop (dark background par chamke)
  const pick = (key) => {
    if (isHex(own[key])) return own[key];
    if (isDark && isHex(lightOwn[key])) return mix(lightOwn[key], WHITE, 0.4);
    return null;
  };
  const primary = pick("primary");
  const secondary = pick("secondary");
  const accent = pick("accent");

  const p = { ...base };
  if (primary) {
    p.primary = primary;
    p.primaryForeground = readableOn(primary);
    p.primaryContainer = isDark ? mix(primary, BLACK, 0.65) : mix(primary, WHITE, 0.8);
    p.surfaceTint = isDark ? mix(primary, base.surface, 0.85) : mix(primary, WHITE, 0.9);
    p.sidebar = isDark ? mix(primary, BLACK, 0.82) : primary;
    p.sidebarForeground = isDark ? base.text : p.primaryForeground;
    p.sidebarMuted = isDark ? mix(primary, WHITE, 0.55) : mix(primary, WHITE, 0.75);
  }
  if (secondary) {
    p.secondary = secondary;
    p.secondaryForeground = readableOn(secondary);
    p.sidebarActive = isDark ? mix(secondary, BLACK, 0.5) : secondary;
    p.sidebarActiveForeground = readableOn(p.sidebarActive);
  }
  if (accent) {
    p.accent = accent;
    p.accentForeground = readableOn(accent);
  }

  // Safed sidebar: page jaisa, chuna hua item halka primary
  if (sidebarStyle === "light") {
    p.sidebar = p.surface;
    p.sidebarForeground = p.text;
    p.sidebarMuted = p.muted;
    p.sidebarActive = p.surfaceTint;
    p.sidebarActiveForeground = p.primary;
  }
  return p;
};

const fontVar = (key) => (FONT_OPTIONS[key] ? `var(${FONT_OPTIONS[key].cssVar})` : null);

/** overrides = backend /api/theme ka `theme` (ya settings screen ka draft) */
export const buildTheme = (overrides = {}) => {
  const layout = {
    density: overrides.layout?.density || "comfortable",
    sidebar: overrides.layout?.sidebar || "light", // design: safed sidebar; Settings > Theme se hara (brand)
    contentWidth: overrides.layout?.contentWidth || "default",
  };
  return {
    brand: { ...defaultTheme.brand, faviconUrl: null, ...overrides.brand },
    colors: {
      light: buildPalette("light", overrides, layout.sidebar),
      dark: buildPalette("dark", overrides, layout.sidebar),
    },
    radius: {
      base: overrides.radius?.base != null ? `${overrides.radius.base}px` : defaultTheme.radius.base,
      card: overrides.radius?.card != null ? `${overrides.radius.card}px` : defaultTheme.radius.card,
    },
    typography: {
      heading: fontVar(overrides.typography?.heading),
      body: fontVar(overrides.typography?.body),
    },
    layout,
    defaultMode: overrides.defaultMode || "light", // Stitch design system light hai; user chahe to dark chune
    banners: overrides.banners || [],
  };
};

/** Ek mode ke saare CSS variables { "--aq-primary": "#..." , ... } (html par ya preview box par) */
export const cssVarsFor = (theme, mode) => {
  const vars = {};
  const palette = theme.colors[mode];
  for (const [key, cssVar] of Object.entries(COLOR_VARS)) if (palette[key]) vars[cssVar] = palette[key];
  vars["--aq-radius"] = theme.radius.base;
  vars["--aq-radius-card"] = theme.radius.card;
  if (theme.typography.heading) vars["--aq-font-heading"] = theme.typography.heading;
  if (theme.typography.body) vars["--aq-font-body"] = theme.typography.body;
  vars["--aq-content-width"] = CONTENT_WIDTHS[theme.layout.contentWidth];
  return vars;
};
