"use client";

import { Badge, Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { STATUS_TONE } from "../utils";

/** Global / shop ka naam */
export function TypeBadge({ category }) {
  const { t } = useI18n();
  return category.isGlobal ? (
    <Badge tone="warning">
      <Icon name="globe" size={12} />
      {t("categories.global")}
    </Badge>
  ) : (
    <Badge tone="info">
      <Icon name="store" size={12} />
      {category.shop?.name || t("categories.scopeShop")}
    </Badge>
  );
}

export function StatusBadge({ status }) {
  const { t } = useI18n();
  return <Badge tone={STATUS_TONE[status]}>{t(`categories.status.${status}`)}</Badge>;
}

/** Category ki chhoti tasveer (na ho to icon) */
export function CategoryThumb({ category, size = 40 }) {
  return category.imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- upload kiya hua image (storage URL)
    <img
      src={category.imageUrl}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-theme border border-border object-cover"
    />
  ) : (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-theme bg-surface-tint text-primary"
    >
      <Icon name="folderTree" size={Math.round(size * 0.45)} />
    </span>
  );
}
