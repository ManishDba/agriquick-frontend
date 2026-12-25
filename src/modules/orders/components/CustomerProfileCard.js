"use client";

import Link from "next/link";
import { Icon } from "@/components/ui";
import { LogoutButton, useAuth } from "@/modules/auth";
import { useShoppingShop } from "@/modules/cart";
import { isFeatureEnabled } from "@/config/features";
import { useI18n } from "@/i18n";
import { initials } from "@/lib/format";
import { useAddresses, useOrders } from "../hooks/useOrderQueries";
import { orderHref } from "../config/navigation";

const PROFILE_HREF = "/dashboard/profile";

/** Customer ka chhota parichay (Stitch: farmer account): naam, mobile, gaon, dukaan, kul orders */
export default function CustomerProfileCard({ className = "" }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { shop } = useShoppingShop();
  const addresses = useAddresses();
  const orders = useOrders({ limit: 1 });
  const home = addresses.data?.find((a) => a.isDefault) || addresses.data?.[0];
  const total = orders.data?.pagination?.total;

  const rows = [
    { icon: "mapPin", label: t("orders.profileCard.village"), value: home ? [home.address, home.city].filter(Boolean).join(", ") : null, empty: t("orders.profileCard.noAddress") },
    { icon: "store", label: t("orders.profileCard.shop"), value: isFeatureEnabled("cart") ? shop?.name : user?.shop?.name },
    { icon: "receipt", label: t("orders.profileCard.orders"), value: total == null ? null : String(total), href: orderHref.list },
  ];

  return (
    <section className={`rounded-card border border-border bg-surface p-5 shadow-card ${className}`}>
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-xl font-bold text-primary-foreground">
          {initials(user?.name, user?.email)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-heading text-lg font-semibold">{user?.name || user?.email}</p>
          <p className={`truncate text-sm text-muted ${user?.phone ? "font-mono" : ""}`}>{user?.phone || user?.email}</p>
        </div>
      </div>
      <dl className="mt-4 space-y-2.5 border-t border-border pt-4 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex items-start gap-2">
            <Icon name={r.icon} size={16} className="mt-0.5 shrink-0 text-primary" />
            <dt className="whitespace-nowrap font-semibold">{r.label}:</dt>
            <dd className="min-w-0 text-muted">
              {r.value ? (
                r.href ? (
                  <Link href={r.href} className="hover:text-primary hover:underline">
                    {r.value}
                  </Link>
                ) : (
                  r.value
                )
              ) : (
                r.empty || "-"
              )}
            </dd>
          </div>
        ))}
      </dl>
      <Link
        href={PROFILE_HREF}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-theme border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-muted"
      >
        <Icon name="edit" size={16} />
        {t("orders.profileCard.edit")}
      </Link>
      <LogoutButton className="mt-1 w-full justify-center" />
    </section>
  );
}
