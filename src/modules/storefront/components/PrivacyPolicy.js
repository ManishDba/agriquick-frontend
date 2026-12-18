"use client";

import { BackLink } from "@/components/ui";
import { useI18n } from "@/i18n";

// Gopniyata niti (public, bina login). Google OAuth branding + customers ke liye: /privacy
const SECTIONS = ["collect", "use", "share", "retention", "choices", "security"];

export default function PrivacyPolicy() {
  const { t } = useI18n();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 pb-28 sm:px-6 lg:pb-12">
      <BackLink href="/">{t("store.privacy.back")}</BackLink>
      <h1 className="mt-4 font-heading text-2xl font-bold text-text sm:text-3xl">{t("store.privacy.title")}</h1>
      <p className="mt-1 text-sm text-muted">{t("store.privacy.updated")}</p>
      <p className="mt-6 text-text">{t("store.privacy.intro")}</p>
      <div className="mt-6 space-y-4">
        {SECTIONS.map((key) => (
          <section key={key} className="rounded-card border border-border bg-surface p-5 shadow-card">
            <h2 className="font-heading text-lg font-semibold text-text">{t(`store.privacy.sections.${key}.title`)}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t(`store.privacy.sections.${key}.body`)}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
