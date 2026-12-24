"use client";

import { useState } from "react";
import Link from "next/link";
import { BackLink, Badge, Button, ConfirmDialog, DetailCard as Card, DetailItem, Dialog, ErrorBanner, Icon, SelectField, SkeletonRows, TextAreaField, TextField, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { UserFormDialog } from "@/modules/access";
import { isFeatureEnabled } from "@/config/features";
import { useI18n } from "@/i18n";
import { formatDate, formErrors } from "@/lib/format";
import { useSetPlan } from "@/modules/admin/api";
import ShopModulesCard from "@/modules/admin/components/ShopModulesCard";
import { useSetShopStatus, useShop } from "../hooks/useShopQueries";
import CustomerAppCard from "./CustomerAppCard";
import ShopAvatar from "./ShopAvatar";
import ShopFormDialog from "./ShopFormDialog";
import LogoUploader from "./LogoUploader";
import { ShopPaymentSettingsCard } from "@/modules/payments";
import { ShopRulesCard } from "@/modules/returns";

const STATUS_TONE = { active: "success", inactive: "neutral", suspended: "danger", blocked: "danger" };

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
  const [suspending, setSuspending] = useState(false);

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

  const changeStatus = (status) => setStatus.mutateAsync({ id: shop.id, status }).then(() => notify.success(t("shops.detail.statusChanged")));

  return (
    <div className="space-y-6">
      {showBack && (
        <BackLink href="/dashboard/shops">{t("shops.detail.back")}</BackLink>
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
          {canToggle && shop.status !== "suspended" && (
            <Button variant="dangerOutline" icon="ban" onClick={() => setSuspending(true)}>
              {t("shops.detail.suspend")}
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
        <p role="status" className={`rounded-theme px-4 py-2.5 text-sm font-medium ${shop.status === "suspended" ? "bg-danger-container text-danger" : "bg-accent/25"}`}>
          {t(shop.status === "suspended" ? "shops.detail.suspendedBanner" : "shops.detail.inactiveBanner")}
          {shop.statusReason && <span className="block font-normal">{t("shops.detail.reason", { reason: shop.statusReason })}</span>}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={t("shops.detail.contact")} icon="phone">
            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label={t("shops.detail.owner")} value={shop.ownerName} emptyText={t("shops.detail.notSet")} />
              <DetailItem label={t("shops.detail.mobile")} value={shop.phone} mono emptyText={t("shops.detail.notSet")} />
              <DetailItem label={t("shops.detail.email")} value={shop.email} emptyText={t("shops.detail.notSet")} />
              <DetailItem label={t("shops.detail.gst")} value={shop.gstNumber} mono emptyText={t("shops.detail.notSet")} />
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

          {me.role.key === "SUPER_ADMIN" && <ShopModulesCard shopId={shop.id} />}

          {/* Grahak ke app mein kya dikhe: shop admin (apni) + super admin */}
          {canEdit && <CustomerAppCard shopId={shop.id} />}

          <ShopTeam shop={shop} />
        </div>

        <div className="space-y-6">
          {canToggle && <PlanCard key={`${shop.plan}-${shop.planStatus}-${shop.planExpiresAt}`} shop={shop} />}
          {/* Cash on delivery + maal wapsi chalu / band: Super Admin (koi bhi shop) / shop admin (apni) */}
          {(isPlatform || Number(me.shopId) === Number(shop.id)) && <ShopRulesCard shopId={shop.id} />}
          {/* Bhugtan ke tareeke + apna gateway: Super Admin (koi bhi shop) / shop admin (apni) */}
          {isFeatureEnabled("payments") && (me.role.key === "SUPER_ADMIN" || (me.role.scope === "shop" && Number(me.shopId) === Number(shop.id) && can("payment.manage"))) && (
            <ShopPaymentSettingsCard shopId={shop.id} />
          )}
          <Card title={t("shops.logo.title")} icon="imagePlus">
            <LogoUploader shop={shop} canEdit={canEdit} />
          </Card>
          <Card title={t("shops.detail.shopUrl")} icon="store">
            <dl className="grid gap-3">
              <DetailItem label={t("shops.detail.shopUrl")} value={shop.slug} mono emptyText={t("shops.detail.notSet")} />
              <DetailItem label={t("shops.detail.created")} value={formatDate(shop.createdAt, locale)} emptyText={t("shops.detail.notSet")} />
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

      {suspending && (
        <SuspendDialog
          shop={shop}
          onClose={() => setSuspending(false)}
          onConfirm={(reason) =>
            setStatus.mutateAsync({ id: shop.id, status: "suspended", reason }).then(() => {
              setSuspending(false);
              notify.success(t("shops.detail.statusChanged"));
            })
          }
          busy={setStatus.isPending}
          error={setStatus.error}
        />
      )}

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

      {shop.adminCount === 0 && <p className="mb-3 rounded-theme bg-accent/25 px-3 py-2 text-xs font-medium">{t("shops.detail.noAdmin")}</p>}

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

/** Suspend: wajah zaroori (shop ke admins ko email / suchna mein jaati hai) */
function SuspendDialog({ shop, onClose, onConfirm, busy, error }) {
  const { t } = useI18n();
  const notify = useNotify();
  const [reason, setReason] = useState("");
  const err = formErrors(error, t).fields;
  return (
    <Dialog
      open
      onClose={onClose}
      title={t("shops.detail.suspendTitle", { name: shop.name })}
      description={t("shops.detail.suspendHint")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button variant="danger" icon="ban" loading={busy} disabled={!reason.trim()} onClick={() => onConfirm(reason.trim()).catch((e) => !e.errors && notify.error(e))}>
            {t("shops.detail.suspend")}
          </Button>
        </>
      }
    >
      <TextAreaField label={t("shops.detail.reasonLabel")} required rows={3} maxLength={300} value={reason} error={err.reason} onChange={(e) => setReason(e.target.value)} />
    </Dialog>
  );
}

/** Subscription plan (future-ready, sirf super admin): plan, haalat, kab tak */
function PlanCard({ shop }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const setPlan = useSetPlan();
  const [v, setV] = useState({ plan: shop.plan || "free", planStatus: shop.planStatus || "active", planExpiresAt: shop.planExpiresAt ? String(shop.planExpiresAt).slice(0, 10) : "" });
  const dirty = v.plan !== (shop.plan || "free") || v.planStatus !== (shop.planStatus || "active") || v.planExpiresAt !== (shop.planExpiresAt ? String(shop.planExpiresAt).slice(0, 10) : "");
  const save = () => setPlan.mutate({ shopId: shop.id, ...v, planExpiresAt: v.planExpiresAt || null }, { onSuccess: () => notify.success(t("shops.plan.saved")), onError: (e) => notify.error(e) });
  return (
    <Card title={t("shops.plan.title")} icon="rupee">
      <div className="space-y-3">
        <SelectField
          label={t("shops.plan.plan")}
          value={v.plan}
          onChange={(e) => setV((x) => ({ ...x, plan: e.target.value }))}
          options={["free", "basic", "pro"].map((p) => ({ value: p, label: t(`admin.plans.name.${p}`) }))}
        />
        <SelectField
          label={t("shops.plan.status")}
          value={v.planStatus}
          onChange={(e) => setV((x) => ({ ...x, planStatus: e.target.value }))}
          options={["trial", "active", "past_due", "cancelled", "expired"].map((p) => ({ value: p, label: t(`shops.plan.statuses.${p}`) }))}
        />
        <TextField label={t("shops.plan.expires")} type="date" value={v.planExpiresAt} onChange={(e) => setV((x) => ({ ...x, planExpiresAt: e.target.value }))} />
        {shop.planExpiresAt && <p className="text-xs text-muted">{t("shops.plan.until", { date: formatDate(shop.planExpiresAt, locale) })}</p>}
        <Button size="sm" icon="badgeCheck" disabled={!dirty} loading={setPlan.isPending} onClick={save}>
          {t("shops.plan.save")}
        </Button>
      </div>
    </Card>
  );
}
