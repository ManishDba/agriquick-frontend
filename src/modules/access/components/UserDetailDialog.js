"use client";

import { useState } from "react";
import { Badge, Button, ConfirmDialog, Dialog, ErrorBanner, SkeletonRows } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useSetUserStatus, useUser } from "../hooks/useAccessQueries";
import { SCOPE_TONE, STATUS_TONE, formatDate, initials } from "../utils";

/**
 * Ek user ki poori jaankari (role ki permissions bhi) + account chalu/band karna.
 *   canManage: user.manage permission (backend phir bhi role/shop jaanchta hai)
 */
export default function UserDetailDialog({ userId, me, canManage, onClose, onEdit, onChanged }) {
  const { t } = useI18n();
  const open = userId != null;
  const { data: user, error, isPending, refetch } = useUser(userId);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("access.users.detail.title")}
      size="lg"
      footer={
        user &&
        canManage && (
          <Button variant="secondary" icon="edit" onClick={() => onEdit(user)}>
            {t("access.users.edit")}
          </Button>
        )
      }
    >
      {error && <ErrorBanner error={error} onRetry={() => refetch()} />}
      {open && isPending && <SkeletonRows rows={4} />}
      {user && <UserDetail user={user} me={me} canManage={canManage} onStatusChanged={onChanged} />}
    </Dialog>
  );
}

function UserDetail({ user, me, canManage, onStatusChanged }) {
  const { t, locale } = useI18n();
  const isSelf = user.id === me.id;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
          {initials(user.name, user.email)}
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-heading text-lg font-semibold">
            <span className="truncate">{user.name || user.email}</span>
            {isSelf && <Badge tone="info">{t("access.users.you")}</Badge>}
          </p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <Badge tone={STATUS_TONE[user.status]} className="ml-auto">
          {t(`access.status.${user.status}`)}
        </Badge>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2">
        <Item label={t("access.users.detail.role")}>
          <span className="flex flex-wrap items-center gap-2">
            {user.role.name}
            <Badge tone={SCOPE_TONE[user.role.scope]}>{t(`access.scope.${user.role.scope}`)}</Badge>
          </span>
        </Item>
        <Item label={t("access.users.detail.shop")}>{user.shop?.name || t("access.users.noShop")}</Item>
        <Item label={t("access.users.detail.mobile")}>
          <span className="font-mono">{user.phone || "-"}</span>
        </Item>
        <Item label={t("access.users.detail.language")}>{user.language === "hi" ? "हिंदी" : "English"}</Item>
        <Item label={t("access.users.detail.joined")}>{formatDate(user.createdAt, locale)}</Item>
        <Item label={t("access.users.detail.lastLogin")}>
          {formatDate(user.lastLoginAt, locale, true) || t("access.users.never")}
        </Item>
      </dl>

      <section>
        <h3 className="text-sm font-semibold">{t("access.users.detail.permissions")}</h3>
        <p className="text-xs text-muted">{t("access.users.detail.permissionsHint")}</p>
        {user.permissions.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {user.permissions.map((p) => (
              <li key={p} className="rounded-full bg-surface-tint px-2.5 py-1 font-mono text-xs text-primary">
                {p}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">{t("access.users.detail.noPermissions")}</p>
        )}
      </section>

      {canManage && !isSelf && <StatusActions user={user} onChanged={onStatusChanged} />}
    </div>
  );
}

/** Activate turant; deactivate/block se pehle "pakka?" (user har jagah se logout ho jata hai) */
function StatusActions({ user, onChanged }) {
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(null); // "inactive" | "blocked"
  const setStatus = useSetUserStatus();
  const busy = setStatus.isPending;
  const error = confirm ? null : setStatus.error; // confirm dialog apni galti khud dikhata hai
  const name = user.name || user.email;

  const change = async (status) => {
    const { user: updated } = await setStatus.mutateAsync({ id: user.id, status });
    onChanged(updated, t("access.users.detail.statusChanged"));
  };

  const activate = () => change("active").catch(() => {}); // galti upar ErrorBanner mein

  return (
    <section className="space-y-3 rounded-card border border-border p-4">
      <h3 className="text-sm font-semibold">{t("access.users.detail.account")}</h3>
      <ErrorBanner error={error} />
      <div className="flex flex-wrap gap-2">
        {user.status !== "active" && (
          <Button size="sm" onClick={activate} loading={busy}>
            {t("access.users.detail.activate")}
          </Button>
        )}
        {user.status !== "inactive" && (
          <Button size="sm" variant="secondary" onClick={() => setConfirm("inactive")} disabled={busy}>
            {t("access.users.detail.deactivate")}
          </Button>
        )}
        {user.status !== "blocked" && (
          <Button size="sm" variant="dangerOutline" icon="lock" onClick={() => setConfirm("blocked")} disabled={busy}>
            {t("access.users.detail.block")}
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        onConfirm={() => change(confirm)}
        danger={confirm === "blocked"}
        title={
          confirm === "blocked" ? t("access.users.detail.confirmBlockTitle") : t("access.users.detail.confirmDeactivateTitle")
        }
        message={
          confirm === "blocked"
            ? t("access.users.detail.confirmBlock", { name })
            : t("access.users.detail.confirmDeactivate", { name })
        }
        confirmLabel={confirm === "blocked" ? t("access.users.detail.block") : t("access.users.detail.deactivate")}
      />
    </section>
  );
}

function Item({ label, children }) {
  return (
    <div className="rounded-theme bg-surface-muted px-3 py-2.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{children}</dd>
    </div>
  );
}
