// Platform ki default theme = "AgriQuick Fresh Commerce" design system (ui/agriquick_design_system.md).
// Admin ki theme (backend /api/theme) iske upar lagti hai: buildTheme.js
//   default  <-  platform (SUPER_ADMIN)  <-  shop (SHOP_ADMIN)
// Components mein kabhi rang hardcode mat karo: hamesha Tailwind tokens
// (bg-primary, bg-surface, text-muted, border-border, bg-accent ...) use karo.

export const defaultTheme = {
  brand: {
    name: "AgriQuick",
    tagline: "Khad, beej aur keetnashak, ek bharosemand dukaan",
    logoUrl: null, // null -> default icon
  },
  radius: {
    base: "8px", // buttons, inputs
    card: "16px", // cards, modals
  },
  typography: {
    heading: null, // null -> Wix Madefor Display
    body: null, // null -> Instrument Sans
  },
  colors: {
    light: {
      primary: "#176B3A", // dark agri green
      primaryForeground: "#FFFFFF",
      primaryContainer: "#C1FFD4",
      secondary: "#299D55", // fresh green
      secondaryForeground: "#00210D",
      accent: "#F5B82E", // golden yellow
      accentForeground: "#261900",
      background: "#F7F9F5", // page canvas
      surface: "#FFFFFF", // cards
      surfaceMuted: "#EFF1EE",
      surfaceTint: "#E8F4E8",
      text: "#141E17",
      muted: "#3E4941",
      border: "#BDCABE",
      danger: "#BA1A1A",
      dangerContainer: "#FFDAD6",
      success: "#176B3A",
      successContainer: "#C1FFD4",
      // Admin sidebar (reference: gehra hara)
      sidebar: "#176B3A",
      sidebarForeground: "#FFFFFF",
      sidebarMuted: "#C1FFD4",
      sidebarActive: "#299D55",
      sidebarActiveForeground: "#00210D",
    },
    dark: {
      primary: "#6FD69A",
      primaryForeground: "#00391B",
      primaryContainer: "#0F5129",
      secondary: "#8BDDA2",
      secondaryForeground: "#00210D",
      accent: "#F5B82E",
      accentForeground: "#261900",
      background: "#0E1511",
      surface: "#161F19",
      surfaceMuted: "#1D2821",
      surfaceTint: "#1A2E21",
      text: "#E1E9E2",
      muted: "#B4C2B6",
      border: "#3A473D",
      danger: "#FFB4AB",
      dangerContainer: "#5C0B0B",
      success: "#6FD69A",
      successContainer: "#0F5129",
      sidebar: "#102419",
      sidebarForeground: "#E1E9E2",
      sidebarMuted: "#9FC9AD",
      sidebarActive: "#1F6B3F",
      sidebarActiveForeground: "#FFFFFF",
    },
  },
};

// colors key -> CSS variable (globals.css mein Tailwind tokens inhi se bane hain)
export const COLOR_VARS = {
  primary: "--aq-primary",
  primaryForeground: "--aq-primary-foreground",
  primaryContainer: "--aq-primary-container",
  secondary: "--aq-secondary",
  secondaryForeground: "--aq-secondary-foreground",
  accent: "--aq-accent",
  accentForeground: "--aq-accent-foreground",
  background: "--aq-background",
  surface: "--aq-surface",
  surfaceMuted: "--aq-surface-muted",
  surfaceTint: "--aq-surface-tint",
  text: "--aq-text",
  muted: "--aq-muted",
  border: "--aq-border",
  danger: "--aq-danger",
  dangerContainer: "--aq-danger-container",
  success: "--aq-success",
  successContainer: "--aq-success-container",
  sidebar: "--aq-sidebar",
  sidebarForeground: "--aq-sidebar-foreground",
  sidebarMuted: "--aq-sidebar-muted",
  sidebarActive: "--aq-sidebar-active",
  sidebarActiveForeground: "--aq-sidebar-active-foreground",
};
