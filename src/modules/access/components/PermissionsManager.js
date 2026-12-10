"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Icon,
  PageHeader,
  SkeletonRows,
  controlClass,
  useNotify,
} from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { useDeletePermission, usePermissions } from "../hooks/useAccessQueries";
import { groupPermissions } from "../utils";
import PermissionFormDialog from "./PermissionFormDialog";

// Permissions group-wise. System (app ke code wali) permissions delete nahi hoti.
export default function PermissionsManager() {
  const { t } = useI18n();
  const { user: me } = useAuth();
  const canEdit = me.role.scope === "platform";

  const permissions = usePermissions();
  const deletePermission = useDeletePermission();
  const notify = useNotify();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(null); // null | { permission? }
  const [deleting, setDeleting] = useState(null);

  const q = search.trim().toLowerCase();
  const all = permissions.data || [];
  const filtered = q
    ? all.filter((p) => [p.key, p.description, p.group].some((v) => v?.toLowerCase().includes(q)))
    : all;
  const groups = groupPermissions(filtered);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("access.permissions.title")}
        description={t("access.permissions.description")}
        actions={
          canEdit && (
            <Button icon="plus" onClick={() => setForm({})}>
              {t("access.permissions.add")}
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

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="border-b border-border bg-surface-muted/60 p-4">
          <label className="relative block max-w-md">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("access.permissions.searchPlaceholder")}
              className={`${controlClass} border-border pl-10`}
            />
          </label>
        </div>

        {permissions.error && (
          <div className="p-4">
            <ErrorBanner error={permissions.error} onRetry={() => permissions.refetch()} />
          </div>
        )}

        {permissions.isPending ? (
          <SkeletonRows />
        ) : groups.length === 0 && !permissions.error ? (
          <EmptyState icon="key" title={t("access.permissions.emptyTitle")} />
        ) : (
          <div className="divide-y divide-border">
            {groups.map(([group, items]) => (
              <section key={group} aria-labelledby={`perm-group-${group}`}>
                <h2
                  id={`perm-group-${group}`}
                  className="bg-surface-muted px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wide text-muted"
                >
                  {group}
                </h2>
                <ul className="divide-y divide-border">
                  {items.map((p) => (
                    <PermissionRow
                      key={p.id}
                      permission={p}
                      canEdit={canEdit}
                      onEdit={() => setForm({ permission: p })}
                      onDelete={() => setDeleting(p)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>

      <PermissionFormDialog
        open={form !== null}
        permission={form?.permission}
        onClose={() => setForm(null)}
        onSaved={(permission, message) => {
          setForm(null);
          notify.success(message);
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          await deletePermission.mutateAsync(deleting.id);
          notify.success(t("access.permissions.deleted"));
        }}
        danger
        title={t("access.permissions.confirmDeleteTitle")}
        message={t("access.permissions.confirmDelete", { key: deleting?.key })}
        confirmLabel={t("access.permissions.delete")}
      />
    </div>
  );
}

function PermissionRow({ permission: p, canEdit, onEdit, onDelete }) {
  const { t } = useI18n();
  return (
    <li className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold">{p.key}</span>
          {p.isSystem && (
            <span title={t("access.permissions.systemHint")}>
              <Badge>
                <Icon name="lock" size={12} />
                {t("access.system")}
              </Badge>
            </span>
          )}
        </p>
        {p.description && <p className="mt-0.5 text-sm text-muted">{p.description}</p>}
      </div>
      <Badge tone="info">{t("access.permissions.rolesCount", { count: p.roleCount })}</Badge>
      {canEdit && (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" icon="edit" onClick={onEdit}>
            {t("access.permissions.edit")}
          </Button>
          {!p.isSystem && (
            <Button size="sm" variant="ghost" icon="trash" onClick={onDelete} className="text-danger hover:text-danger">
              {t("access.permissions.delete")}
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
