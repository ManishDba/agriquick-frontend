"use client";

import { useAuth } from "../context/AuthProvider";
import { useI18n } from "@/i18n";
import PageHeader from "@/components/ui/PageHeader";

// Dashboard ki heading (role ka naam + title). Email / role / shop / permissions: Settings > Mera account (AccountDetails).
export default function AccountSummary({ titleKey, descriptionKey }) {
  const { user } = useAuth();
  const { t } = useI18n();
  if (!user) return null;
  return <PageHeader eyebrow={user.role.name} title={t(titleKey)} description={descriptionKey ? t(descriptionKey) : null} />;
}
