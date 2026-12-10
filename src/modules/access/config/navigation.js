// Is module ke dashboard menu items. Jiske paas permission nahi, use item dikhta hi nahi
// (page khud bhi ProtectedRoute se bachaa hai, aur asli jaanch backend karta hai).
export const accessNavigation = [
  { href: "/dashboard/users", labelKey: "access.nav.users", icon: "users", permission: "user.view" },
  { href: "/dashboard/roles", labelKey: "access.nav.roles", icon: "shield", permission: "role.manage" },
  { href: "/dashboard/permissions", labelKey: "access.nav.permissions", icon: "key", permission: "role.manage" },
];
