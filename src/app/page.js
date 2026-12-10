"use client";

import Link from "next/link";
import { HealthStatus } from "@/modules/health";
import { isFeatureEnabled } from "@/config/features";
import { useI18n, LanguageToggle } from "@/i18n";
import BrandLogo from "@/theme/components/BrandLogo";
import { ThemeBanners } from "@/modules/theme";

// app/ folder sirf pages/routing ke liye. Asli kaam modules mein hota hai.
// (Storefront home page apne module mein baad mein banega.)
export default function Home() {
  const { t } = useI18n();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-16">
      <div className="flex items-center justify-between">
        <BrandLogo size={40} />
        <LanguageToggle />
      </div>
      <ThemeBanners />
      <Link
        href="/login"
        className="w-fit rounded-theme bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-secondary hover:text-secondary-foreground"
      >
        {t("health.login")}
      </Link>
      {isFeatureEnabled("health") && <HealthStatus />}
    </main>
  );
}
