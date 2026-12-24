import { isFeatureEnabled } from "./features";
import { accessNavigation } from "@/modules/access/config/navigation";
import { shopsNavigation } from "@/modules/shops/config/navigation";
import { themeNavigation } from "@/modules/theme/config/navigation";
import { notificationsNavigation, notificationsHref, NOTIFICATION_SETTINGS_HIDDEN_ROLES } from "@/modules/notifications/config/navigation";
import { auditSettings } from "@/modules/audit/config/auditOptions";

// Settings page (/dashboard/settings) ke groups: wahi module items jo pehle sidebar mein the, ab ek jagah.
// Item ka chhota vivaran: settings.desc.<id> (id = href ka /dashboard/ ke baad wala hissa, "/" -> "_").
// Naya setting = module ke navigation config mein item + yahan group mein.
export const settingsHref = "/dashboard/settings";

const ALL_GROUPS = [
  {
    key: "account",
    items: [
      { href: "/dashboard/profile", labelKey: "account.title", icon: "user" },
      { href: notificationsHref.settings, labelKey: "notifications.settings.title", icon: "bell", feature: "notifications", hideForRoles: NOTIFICATION_SETTINGS_HIDDEN_ROLES },
      { href: notificationsHref.center, labelKey: "notifications.nav.center", icon: "history", feature: "notifications" },
    ],
  },
  { key: "access", feature: "access", items: accessNavigation },
  { key: "shop", feature: "shops", items: shopsNavigation },
  { key: "appearance", feature: "theme", items: themeNavigation },
  { key: "notifications", feature: "notifications", items: notificationsNavigation.filter((i) => i.href !== notificationsHref.center) },
  {
    key: "security",
    items: [
      // Login OTP: sirf super admin (page + backend dono jaanchte hain)
      { href: "/dashboard/admin/otp", labelKey: "admin.otp.title", icon: "key", scopes: ["platform"], permission: "shop.manage" },
      ...auditSettings.map((i) => ({ ...i, feature: "audit" })),
    ],
  },
];

/** Function (constant nahi): module ka switch app chalte hue badal sakta hai */
export const getSettingsGroups = () => ALL_GROUPS.filter((g) => !g.feature || isFeatureEnabled(g.feature)).map((g) => ({
  ...g,
  items: g.items.filter((i) => !i.feature || isFeatureEnabled(i.feature)),
}));

export const settingsItemId = (href) => href.replace("/dashboard/", "").replace(/[/?=&]/g, "_");
