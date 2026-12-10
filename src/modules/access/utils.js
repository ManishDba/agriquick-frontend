// Access module ke chhote helpers (UI ke liye). Common wale: @/lib/format
export { initials, formatDate, formErrors } from "@/lib/format";

export const STATUS_TONE = { active: "success", inactive: "neutral", blocked: "danger" };
export const SCOPE_TONE = { platform: "warning", shop: "info", self: "neutral" };
export const SCOPES = ["platform", "shop", "self"];

/** Permissions ko group ke hisaab se: [[group, [perm...]], ...] */
export const groupPermissions = (permissions) => {
  const groups = new Map();
  for (const p of permissions) {
    const group = p.group || p.key.split(".")[0];
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(p);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
};
