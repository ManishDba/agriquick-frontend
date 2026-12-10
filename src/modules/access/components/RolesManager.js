"use client";

import { useState } from "react";
import { Badge, Button, ConfirmDialog, EmptyState, ErrorBanner, Icon, PageHeader, SkeletonRows, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { useDeleteRole, usePermissions, useRoles } from "../hooks/useAccessQueries";
import { SCOPE_TONE } from "../utils";
import RoleFormDialog from "./RoleFormDialog";

// Roles ki list. Badalna sirf platform admin (backend bhi yahi jaanchta hai);
// baaki role.manage wale sirf dekh sakte hain.
export default function RolesManager() {
  const { t } = useI18n();
  const { user: me } = useAuth();
  const canEdit = me.role.scope === "platform";

  const roles = useRoles();
  const permissions = usePermissions();
  const deleteRole = useDeleteRole();
  const notify = useNotify();
  const [form, setForm] = useState(null); // null | { role? }
  const [deleting, setDeleting] = useState(null);

  const ready = roles.data && permissions.data;
  const error = roles.error || permissions.error;
  const reloadAll = () => {
    roles.refetch();
    permissions.refetch();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("access.roles.title")}
        description={t("access.roles.description")}
        actions={
          canEdit && (
            <Button icon="plus" onClick={() => setForm({})} disabled={!ready}>
              {t("access.roles.add")}
            </Button>
          )
        }
      />

      {!canEdit && (
        <p className="flex items-center gap-2 rounded-theme bg-surface-muted px-4 py-2.5 text-sm text-muted">
          <Icon name="lock" size={16} />
          {t("access.roles.readOnly")}
        </p>
      )}
      {error && <ErrorBanner error={error} onRetry={reloadAll} />}

      {!ready && !error ? (
        <div className="rounded-card border border-border bg-surface">
          <SkeletonRows rows={4} />
        </div>
      ) : ready && roles.data.length === 0 ? (
        <EmptyState icon="shield" title={t("access.roles.emptyTitle")} />
      ) : (
        ready && (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {roles.data.map((role) => (
              <RoleCard
                key={role.id}
                role={role}
                totalPermissions={permissions.data.length}
                canEdit={canEdit}
                onEdit={() => setForm({ role })}
                onDelete={() => setDeleting(role)}
              />
            ))}
          </ul>
        )
      )}

      <RoleFormDialog
        open={form !== null}
        role={form?.role}
        permissions={permissions.data || []}
        onClose={() => setForm(null)}
        onSaved={(role, message) => {
          setForm(null);
          notify.success(message);
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          await deleteRole.mutateAsync(deleting.id);
          notify.success(t("access.roles.deleted"));
        }}
        danger
        title={t("access.roles.confirmDeleteTitle")}
        message={t("access.roles.confirmDelete", { name: deleting?.name })}
        confirmLabel={t("access.roles.delete")}
      />
    </div>
  );
}

function RoleCard({ role, totalPermissions, canEdit, onEdit, onDelete }) {
  const { t } = useI18n();
  const isSuper = role.key === "SUPER_ADMIN";
  const inUse = role.userCount > 0;
  const shown = role.permissions.slice(0, 6);

  return (
    <li className="flex flex-col rounded-card border border-border bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-heading text-lg font-semibold">{role.name}</h2>
          <p className="truncate font-mono text-xs text-muted">{role.key}</p>
        </div>
        <Badge tone={role.isSystem ? "neutral" : "info"}>{role.isSystem ? t("access.system") : t("access.custom")}</Badge>
      </div>

      {role.description && <p className="mt-2 line-clamp-2 text-sm text-muted">{role.description}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone={SCOPE_TONE[role.scope]}>{t(`access.scope.${role.scope}`)}</Badge>
        <Badge>{t("access.roles.usersCount", { count: role.userCount })}</Badge>
        <Badge>
          {isSuper || role.permissions.length === totalPermissions
            ? t("access.roles.allPermissions")
            : t("access.roles.permissionsCount", { count: role.permissions.length })}
        </Badge>
      </div>

      {!isSuper && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {shown.map((p) => (
            <li key={p} className="rounded-full bg-surface-tint px-2 py-0.5 font-mono text-[11px] text-primary">
              {p}
            </li>
          ))}
          {role.permissions.length > shown.length && (
            <li className="px-1 py-0.5 text-xs text-muted">+{role.permissions.length - shown.length}</li>
          )}
        </ul>
      )}

      {canEdit && (
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <Button size="sm" variant="secondary" icon="edit" onClick={onEdit}>
            {t("access.roles.edit")}
          </Button>
          {!role.isSystem && (
            <Button
              size="sm"
              variant="dangerOutline"
              icon="trash"
              onClick={onDelete}
              disabled={inUse}
              title={inUse ? t("access.roles.inUseHint") : undefined}
            >
              {t("access.roles.delete")}
            </Button>
          )}
          {!role.isSystem && inUse && <span className="text-xs text-muted">{t("access.roles.inUseHint")}</span>}
        </div>
      )}
    </li>
  );
}
