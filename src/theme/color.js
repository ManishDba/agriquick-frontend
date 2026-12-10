// Rang ke chhote helpers (#RRGGBB). Admin sirf 3 rang chunta hai; baaki (text ka rang,
// halke/gehre shade) yahan se bante hain, taaki text hamesha padhne layak rahe.

const toRgb = (hex) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const toHex = (rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

/** a aur b ka mel: amount 0 = a, 1 = b */
export const mix = (a, b, amount) => {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex(x.map((c, i) => c + (y[i] - c) * amount));
};

/** WCAG luminance (0 = kaala, 1 = safed) */
const luminance = (hex) => {
  const [r, g, b] = toRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Do rangon ka contrast (1 se 21). Text ke liye kam se kam 4.5 achha. */
export const contrast = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const DARK_TEXT = "#141e17";
const LIGHT_TEXT = "#ffffff";

/** Is background par kaunsa text rang (safed ya gehra) zyada saaf padhega */
export const readableOn = (background) =>
  contrast(background, LIGHT_TEXT) >= contrast(background, DARK_TEXT) ? LIGHT_TEXT : DARK_TEXT;

export const isHex = (value) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
