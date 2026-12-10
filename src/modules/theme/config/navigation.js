// Theme settings menu: platform admin (global theme) ya shop admin (apni shop ki theme)
export const themeNavigation = [
  {
    href: "/dashboard/settings/theme",
    labelKey: "themeSettings.nav",
    icon: "palette",
    anyPermission: ["theme.platform.manage", "theme.shop.manage"],
  },
];
