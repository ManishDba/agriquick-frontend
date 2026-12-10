"use client";

import { useI18n } from "@/i18n";
import { groupPermissions } from "../utils";

/**
 * Role ki permissions chunna: group-wise checkboxes.
 *   value = ["product.create", ...]   onChange(nextList)
 */
export default function PermissionPicker({ permissions, value, onChange, disabled }) {
  const { t } = useI18n();
  const selected = new Set(value);
  const groups = groupPermissions(permissions);

  const toggle = (key) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange([...next].sort());
  };

  const setGroup = (items, on) => {
    const next = new Set(selected);
    for (const p of items) {
      if (on) next.add(p.key);
      else next.delete(p.key);
    }
    onChange([...next].sort());
  };

  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="flex w-full items-center justify-between gap-3 text-xs font-semibold tracking-wide">
        <span>{t("access.roles.form.permissions")}</span>
        <span className="font-normal text-muted">{t("access.roles.form.selected", { count: selected.size })}</span>
      </legend>

      <div className="grid gap-3 sm:grid-cols-2">
        {groups.map(([group, items]) => {
          const all = items.every((p) => selected.has(p.key));
          return (
            <div key={group} className="rounded-theme border border-border">
              <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-muted px-3 py-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wide">{group}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => setGroup(items, !all)}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    {all ? t("access.roles.form.clearAll") : t("access.roles.form.selectAll")}
                  </button>
                )}
              </div>
              <ul className="divide-y divide-border">
                {items.map((p) => (
                  <li key={p.key}>
                    <label className="flex cursor-pointer items-start gap-3 px-3 py-2 hover:bg-surface-muted/50 has-disabled:cursor-default">
                      <input
                        type="checkbox"
                        checked={selected.has(p.key)}
                        onChange={() => toggle(p.key)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                      />
                      <span className="min-w-0">
                        <span className="block font-mono text-xs font-semibold">{p.key}</span>
                        {p.description && <span className="block text-xs text-muted">{p.description}</span>}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
