"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, ConfirmDialog, ErrorBanner, Icon, SkeletonRows, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { UserFormDialog } from "@/modules/access";
import { isFeatureEnabled } from "@/config/features";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useSetShopStatus, useShop } from "../hooks/useShopQueries";
import ShopAvatar from "./ShopAvatar";
import ShopFormDialog from "./ShopFormDialog";
import LogoUploader from "./LogoUploader";

const STATUS_TONE = { active: "success", inactive: "neutral", blocked: "danger" };

/**
 * Ek shop ki poori jaankari: contact, pata, GST, logo, team.
 *   platform admin: sab + chalu/band; shop admin: apni shop (status nahi)
 */
export default function ShopDetails({ shopId, showBack = false }) {
  const { t, locale } = useI18n();
  const { user: me, can } = useAuth();
  const notify = useNotify();
  const isPlatform = me.role.scope === "platform";
  const { data: shop, error, isPending, refetch } = useShop(shopId);
  const setStatus = useSetShopStatus();
  const [editing, setEditing] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  if (isPending) {
    return (
      <div className="rounded-card border border-border bg-surface">
        <SkeletonRows rows={5} />
      </div>
    );
  }
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;

  const canEdit = can("shop.update");
  const canToggle = isPlatform && can("shop.manage");
  const active = shop.status === "active";

  const changeStatus = (status) =>
    setStatus.mutateAsync({ id: shop.id, status }).then(() => notify.success(t("shops.detail.statusChanged")));

  return (
    <div className="space-y-6">
      {showBack && (
        <Link href="/dashboard/shops" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <Icon name="arrowLeft" size={16} />
          {t("shops.detail.back")}
        </Link>
      )}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <ShopAvatar shop={shop} size={56} />
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              <span className="truncate">{shop.name}</span>
              <Badge tone={STATUS_TONE[shop.status]}>{t(`shops.status.${shop.status}`)}</Badge>
            </h1>
            <p className="truncate font-mono text-xs text-muted">{shop.slug}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {can("theme.shop.manage") && isFeatureEnabled("theme") && (
            <Link
              href={isPlatform ? `/dashboard/settings/theme?shopId=${shop.id}` : "/dashboard/settings/theme"}
              className="inline-flex items-center gap-2 rounded-theme border border-border bg-surface px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
            >
              <Icon name="palette" />
              {t("themeSettings.nav")}
            </Link>
          )}
          {canEdit && (
            <Button variant="secondary" icon="edit" onClick={() => setEditing(true)}>
              {t("shops.detail.edit")}
            </Button>
          )}
          {canToggle &&
            (active ? (
              <Button variant="dangerOutline" icon="power" onClick={() => setConfirmOff(true)}>
                {t("shops.detail.deactivate")}
              </Button>
            ) : (
              <Button icon="power" loading={setStatus.isPending} onClick={() => changeStatus("active").catch(notify.error)}>
                {t("shops.detail.activate")}
              </Button>
            ))}
        </div>
      </header>

      {!active && (
        <p role="status" className="rounded-theme bg-accent/25 px-4 py-2.5 text-sm font-medium">
          {t("shops.detail.inactiveBanner")}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={t("shops.detail.contact")} icon="phone">
            <dl className="grid gap-3 sm:grid-cols-2">
              <Item label={t("shops.detail.owner")} value={shop.ownerName} />
              <Item label={t("shops.detail.mobile")} value={shop.phone} mono />
              <Item label={t("shops.detail.email")} value={shop.email} />
              <Item label={t("shops.detail.gst")} value={shop.gstNumber} mono />
            </dl>
          </Card>

          <Card title={t("shops.detail.address")} icon="mapPin">
            {shop.address || shop.city ? (
              <address className="text-sm not-italic leading-6">
                {shop.address && <span className="block">{shop.address}</span>}
                <span className="block">
                  {[shop.city, shop.state].filter(Boolean).join(", ")}
                  {shop.pincode && <span className="font-mono"> - {shop.pincode}</span>}
                </span>
              </address>
            ) : (
              <p className="text-sm text-muted">{t("shops.detail.notSet")}</p>
            )}
          </Card>

          <ShopTeam shop={shop} />
        </div>

        <div className="space-y-6">
          <Card title={t("shops.logo.title")} icon="imagePlus">
            <LogoUploader shop={shop} canEdit={canEdit} />
          </Card>
          <Card title={t("shops.detail.shopUrl")} icon="store">
            <dl className="grid gap-3">
              <Item label={t("shops.detail.shopUrl")} value={shop.slug} mono />
              <Item label={t("shops.detail.created")} value={formatDate(shop.createdAt, locale)} />
            </dl>
          </Card>
        </div>
      </div>

      <ShopFormDialog
        open={editing}
        shop={shop}
        canEditSlug={isPlatform}
        onClose={() => setEditing(false)}
        onSaved={(saved, message) => {
          setEditing(false);
          notify.success(message);
        }}
      />

      <ConfirmDialog
        open={confirmOff}
        onClose={() => setConfirmOff(false)}
        onConfirm={() => changeStatus("inactive")}
        danger
        title={t("shops.detail.confirmDeactivateTitle")}
        message={t("shops.detail.confirmDeactivate", { name: shop.name })}
        confirmLabel={t("shops.detail.deactivate")}
      />
    </div>
  );
}

/** Shop se jude staff (shop scope roles). Admin wo jiske role mein shop.update hai. */
function ShopTeam({ shop }) {
  const { t } = useI18n();
  const { user: me, can } = useAuth();
  const notify = useNotify();
  const [adding, setAdding] = useState(false);
  const canAdd = isFeatureEnabled("access") && can("user.manage");

  return (
    <Card
      title={t("shops.detail.team")}
      icon="users"
      action={
        canAdd && (
          <Button size="sm" variant="secondary" icon="userPlus" onClick={() => setAdding(true)}>
            {t("shops.detail.addAdmin")}
          </Button>
        )
      }
    >
      <p className="-mt-2 mb-3 text-xs text-muted">
        {t("shops.detail.teamHint")} · {t("shops.detail.customers", { count: shop.customerCount })}
      </p>

      {shop.adminCount === 0 && (
        <p className="mb-3 rounded-theme bg-accent/25 px-3 py-2 text-xs font-medium">{t("shops.detail.noAdmin")}</p>
      )}

      {shop.team.length === 0 ? (
        <p className="text-sm text-muted">{t("shops.detail.teamEmpty")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {shop.team.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
              <Icon name="user" className="text-muted" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{m.name || m.email}</p>
                <p className="truncate text-xs text-muted">
                  {m.email}
                  {m.phone && <span className="font-mono"> · {m.phone}</span>}
                </p>
              </div>
              <Badge tone={m.isAdmin ? "warning" : "info"}>{m.role.name}</Badge>
              {m.status !== "active" && <Badge tone={STATUS_TONE[m.status]}>{t(`access.status.${m.status}`)}</Badge>}
            </li>
          ))}
        </ul>
      )}

      {canAdd && (
        <UserFormDialog
          open={adding}
          defaults={{ roleKey: "SHOP_ADMIN", shopId: shop.id }}
          me={me}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            notify.success(t("shops.detail.adminAdded"));
          }}
        />
      )}
    </Card>
  );
}

function Card({ title, icon, action, children }) {
  return (
    <section className="rounded-card border border-border bg-surface p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
          <Icon name={icon} className="text-primary" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Item({ label, value, mono = false }) {
  const { t } = useI18n();
  return (
    <div className="rounded-theme bg-surface-muted px-3 py-2.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className={`mt-0.5 break-words text-sm font-medium ${mono ? "font-mono" : ""} ${value ? "" : "text-muted"}`}>
        {value || t("shops.detail.notSet")}
      </dd>
    </div>
  );
}
