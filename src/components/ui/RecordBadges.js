"use client";

import Badge from "./Badge";
import Icon from "./Icon";
import { useI18n } from "@/i18n";

// Global/shop records (categories, brands, aage products) ke chhote badges.

/** record = { isGlobal, shop?: { name } } -> "Global" ya shop ka naam */
export function OwnerBadge({ record }) {
  const { t } = useI18n();
  return record.isGlobal ? (
    <Badge tone="warning">
      <Icon name="globe" size={12} />
      {t("common.global")}
    </Badge>
  ) : (
    <Badge tone="info">
      <Icon name="store" size={12} />
      {record.shop?.name || t("common.shop")}
    </Badge>
  );
}

/** active / inactive */
export function StatusBadge({ status }) {
  const { t } = useI18n();
  return <Badge tone={status === "active" ? "success" : "neutral"}>{t(`common.${status}`)}</Badge>;
}

/** Chhoti tasveer; na ho to icon */
export function Thumb({ url, icon = "imagePlus", size = 40, fit = "cover" }) {
  const style = { width: size, height: size };
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- upload kiya hua image (storage URL)
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      style={style}
      className={`shrink-0 rounded-theme border border-border bg-surface ${fit === "contain" ? "object-contain p-0.5" : "object-cover"}`}
    />
  ) : (
    <span style={style} className="flex shrink-0 items-center justify-center rounded-theme bg-surface-tint text-primary">
      <Icon name={icon} size={Math.round(size * 0.45)} />
    </span>
  );
}
