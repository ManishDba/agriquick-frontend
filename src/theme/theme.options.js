// Theme mein kya-kya chuna ja sakta hai. Backend bhi yahi list jaanchta hai
// (agriquick-backend/src/modules/theme/config/theme.options.js) - dono saath badlo.

export const MODES = ["light", "dark", "system"];
export const COLOR_KEYS = ["primary", "secondary", "accent"];

// Fonts app/layout.js mein next/font se load hote hain (CSS variable ke saath).
// hindi: true = Devanagari (Hindi) akshar bhi sundar dikhte hain.
export const FONT_OPTIONS = {
  "wix-madefor": { label: "Wix Madefor Display", cssVar: "--font-wix-madefor", hindi: false },
  "instrument-sans": { label: "Instrument Sans", cssVar: "--font-instrument-sans", hindi: false },
  poppins: { label: "Poppins", cssVar: "--font-poppins", hindi: true },
  mukta: { label: "Mukta", cssVar: "--font-mukta", hindi: true },
  "noto-sans": { label: "Noto Sans", cssVar: "--font-noto-sans", hindi: true },
};

export const LAYOUT_OPTIONS = {
  density: ["comfortable", "compact"],
  sidebar: ["brand", "light"],
  contentWidth: ["default", "wide", "full"],
};

export const CONTENT_WIDTHS = { default: "80rem", wide: "96rem", full: "100%" };

export const RADIUS_LIMITS = { base: [0, 24], card: [0, 32] };
export const BANNER_LIMIT = 5;
