// Taiyar themes (kheti ke rang): Theme settings mein ek tap se rang bhar jaate hain, phir admin badal sakta hai.
// Sirf 3-3 rang; baaki shade buildTheme.js banata hai. Naam: themeSettings.presets.items.<key> (en + hi).
// Naya theme: yahan ek line + dono bhashaon mein naam. Rang ka text par contrast kam se kam 4.5 rakho.
const color = (primary, secondary, accent) => ({ primary, secondary, accent });

export const THEME_PRESETS = [
  { key: "original", colors: { light: color("", "", ""), dark: color("", "", "") } }, // khaali = neeche wali theme
  { key: "freshLeaf", colors: { light: color("#256b29", "#32803a", "#ff9800"), dark: color("#81c784", "#a5d6a7", "#ffb74d") } },
  { key: "mustardField", colors: { light: color("#4a6212", "#637b15", "#ffd21f"), dark: color("#c0d66b", "#d3e38f", "#ffd84a") } },
  { key: "goldenWheat", colors: { light: color("#80520a", "#b8791a", "#f6c945"), dark: color("#e8bb62", "#f0cf8c", "#f6c945") } },
  { key: "richSoil", colors: { light: color("#5d3a24", "#a0673f", "#f0b45a"), dark: color("#d9a981", "#e6c3a5", "#f0b45a") } },
  { key: "monsoonSky", colors: { light: color("#0b5c7a", "#1c7696", "#a4d65e"), dark: color("#74c3e0", "#9dd6ea", "#b4e06f") } },
];

/** Draft ke rang kis taiyar theme jaise hain? (haath se badla ho to null) */
export const presetOf = (colors) =>
  THEME_PRESETS.find((p) => ["light", "dark"].every((m) => ["primary", "secondary", "accent"].every((k) => (colors[m][k] || "").toLowerCase() === p.colors[m][k])))?.key || null;
