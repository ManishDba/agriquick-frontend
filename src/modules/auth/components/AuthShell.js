"use client";

import ThemeToggle from "@/theme/components/ThemeToggle";
import { LanguageToggle } from "@/i18n";

// Login screen ka frame (reference: ui/agriquick_otp_login_sign_up):
// off-white canvas, beech mein card, upar bhasha + theme switch
export default function AuthShell({ children }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-background">
      <div className="flex items-center justify-end gap-2 px-4 pt-4 sm:px-6">
        <LanguageToggle />
        <ThemeToggle compact />
      </div>
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 pb-12">{children}</main>
    </div>
  );
}
