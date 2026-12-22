// Theme settings screen ke helpers: saved theme -> form ka draft, aur preview ke liye mel.

const pickColors = (palette = {}) => ({
  primary: palette.primary || "",
  secondary: palette.secondary || "",
  accent: palette.accent || "",
});

/** Saved theme (backend) -> form draft (sirf badalne wali cheezein; uploads alag) */
export const toDraft = (theme = {}) => ({
  brand: { name: theme.brand?.name || "", tagline: theme.brand?.tagline || "", showName: theme.brand?.showName !== false, nameColor: theme.brand?.nameColor || "", nameAccent: theme.brand?.nameAccent || "" },
  colors: { light: pickColors(theme.colors?.light), dark: pickColors(theme.colors?.dark) },
  typography: { heading: theme.typography?.heading || "", body: theme.typography?.body || "" },
  radius: { base: theme.radius?.base ?? null, card: theme.radius?.card ?? null },
  layout: {
    density: theme.layout?.density || "",
    sidebar: theme.layout?.sidebar || "",
    contentWidth: theme.layout?.contentWidth || "",
  },
  defaultMode: theme.defaultMode || "",
  banners: (theme.banners || []).map(({ id, title, subtitle, linkUrl, active }) => ({
    id,
    title: title || "",
    subtitle: subtitle || "",
    linkUrl: linkUrl || "",
    active: active !== false,
  })),
});

/** Draft -> API body (khaali = default; backend bhi yahi samajhta hai) */
export const toPayload = (draft, scope) => {
  const body = { ...draft, brand: { tagline: draft.brand.tagline, showName: draft.brand.showName, nameColor: draft.brand.nameColor, nameAccent: draft.brand.nameAccent } };
  if (scope === "platform") body.brand.name = draft.brand.name;
  return body;
};

const strip = (obj) => Object.fromEntries(Object.entries(obj || {}).filter(([, v]) => v !== "" && v != null));

/** Draft -> buildTheme() wala roop (khaali values hatao) */
export const draftToOverrides = (draft, { brand = {}, banners = [] } = {}) => ({
  brand: { ...strip(draft.brand), ...brand },
  colors: { light: strip(draft.colors.light), dark: strip(draft.colors.dark) },
  typography: strip(draft.typography),
  radius: strip(draft.radius),
  layout: strip(draft.layout),
  defaultMode: draft.defaultMode || undefined,
  banners,
});

/** Platform ke upar shop (backend ke "effective" jaisa) - sirf preview ke liye */
export const layer = (platform = {}, shop = {}) => ({
  ...platform,
  ...shop,
  brand: { ...platform.brand, ...shop.brand },
  colors: {
    light: { ...platform.colors?.light, ...shop.colors?.light },
    dark: { ...platform.colors?.dark, ...shop.colors?.dark },
  },
  typography: { ...platform.typography, ...shop.typography },
  radius: { ...platform.radius, ...shop.radius },
  layout: { ...platform.layout, ...shop.layout },
  defaultMode: shop.defaultMode || platform.defaultMode,
  banners: shop.banners?.length ? shop.banners : platform.banners || [],
});
