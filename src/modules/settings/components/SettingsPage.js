"use client";

import Link from "next/link";
import { Icon, PageHeader } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { canSee } from "@/config/navigation";
import { getSettingsGroups, settingsItemId } from "@/config/settings";

// Settings: ek jagah se sab (pehle sidebar mein alag-alag the): profile, notification pasand, users / roles / permissions, shop, theme, notification templates / message log.
// Har card tabhi jab permission + feature ho (sidebar wala hi niyam: canSee).
// Email / role / shop aur bhasha yahan nahi: upar profile menu aur profile page par pehle se hain.
export default function SettingsPage() {
  const { t } = useI18n();
  const { user, can } = useAuth();
  const scope = user?.role?.scope;
  const groups = getSettingsGroups().map((g) => ({ ...g, items: g.items.filter((i) => canSee(i, can, scope, user?.role?.key)) })).filter((g) => g.items.length);

  return (
    <div className="space-y-8">
      <PageHeader title={t("settings.title")} description={t("settings.description")} />

      {groups.map((g) => (
        <section key={g.key} aria-labelledby={`settings-${g.key}`} className="space-y-3">
          <div>
            <h2 id={`settings-${g.key}`} className="font-heading text-lg font-semibold">
              {t(`settings.group.${g.key}.title`)}
            </h2>
            <p className="text-sm text-muted">{t(`settings.group.${g.key}.hint`)}</p>
          </div>
          {g.items.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {g.items.map((i) => {
                const id = settingsItemId(i.href);
                const desc = t(`settings.desc.${id}`);
                return (
                  <li key={i.href}>
                    <Link href={i.href} className="flex h-full items-start gap-3 rounded-card border border-border bg-surface p-4 shadow-card transition-colors hover:border-primary">
                      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary">
                        <Icon name={i.icon} size={20} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{t(i.labelKeyByScope?.[scope] || i.labelKey)}</span>
                        {desc !== `settings.desc.${id}` && <span className="block text-sm text-muted">{desc}</span>}
                      </span>
                      <Icon name="chevronRight" size={18} className="mt-1 shrink-0 text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
