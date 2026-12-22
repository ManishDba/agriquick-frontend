"use client";

import { Button, Dialog, ErrorBanner, Icon, SkeletonRows } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useCategory, useCategoryTree } from "../hooks/useCategoryQueries";
import { CategoryThumb, StatusBadge, TypeBadge } from "./CategoryBadges";

/** Ek category: path, jaankari, subcategories (click se unki details), "Add subcategory" */
export default function CategoryDetailDialog({ categoryId, onClose, onOpen, onEdit, onAddSub }) {
  const { t } = useI18n();
  const { data: category, error, isPending, refetch } = useCategory(categoryId);
  const maxDepth = useCategoryTree(null, { enabled: categoryId != null }).data?.maxDepth ?? 3;
  const open = categoryId != null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t("categories.detail.title")}
      footer={
        category && (
          <>
            {category.depth < maxDepth && (
              <Button variant="secondary" icon="plus" onClick={() => onAddSub(category)}>
                {t("categories.detail.addSub")}
              </Button>
            )}
            {category.canEdit && (
              <Button icon="edit" onClick={() => onEdit(category)}>
                {t("categories.edit")}
              </Button>
            )}
          </>
        )
      }
    >
      {error && <ErrorBanner error={error} onRetry={() => refetch()} />}
      {open && isPending && <SkeletonRows rows={4} />}
      {category && (
        <div className="space-y-5">
          <div className="flex items-start gap-4">
            <CategoryThumb category={category} size={72} />
            <div className="min-w-0 space-y-1.5">
              <h3 className="font-heading text-lg font-semibold sm:text-xl">{category.name}</h3>
              <div className="flex flex-wrap gap-2">
                <TypeBadge category={category} />
                <StatusBadge status={category.status} />
              </div>
              {category.description && <p className="text-sm text-muted">{category.description}</p>}
            </div>
          </div>

          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-theme bg-surface-muted px-3 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{t("categories.detail.path")}</dt>
              <dd className="mt-0.5 text-sm font-medium">{category.path.join(" › ")}</dd>
            </div>
            <div className="rounded-theme bg-surface-muted px-3 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{t("categories.detail.slug")}</dt>
              <dd className="mt-0.5 font-mono text-sm">{category.slug}</dd>
            </div>
          </dl>

          {category.status === "inactive" && (
            <p className="rounded-theme bg-accent/25 px-3 py-2 text-xs font-medium">{t("categories.inactiveHint")}</p>
          )}

          <section>
            <h4 className="mb-2 text-sm font-semibold">
              {t("categories.detail.children")} ({category.children.length})
            </h4>
            {category.children.length === 0 ? (
              <p className="text-sm text-muted">{t("categories.detail.noChildren")}</p>
            ) : (
              <ul className="divide-y divide-border rounded-theme border border-border">
                {category.children.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(c.id)}
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-surface-muted/60"
                    >
                      <Icon name="subItem" className="text-muted" />
                      <CategoryThumb category={c} size={32} />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{c.name}</span>
                      {c.childCount > 0 && (
                        <span className="text-xs text-muted">{t("categories.subCount", { count: c.childCount })}</span>
                      )}
                      <TypeBadge category={c} />
                      <StatusBadge status={c.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Dialog>
  );
}
