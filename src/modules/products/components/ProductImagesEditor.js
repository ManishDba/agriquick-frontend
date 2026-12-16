"use client";

import { useEffect, useMemo } from "react";
import { Button, ImagePicker, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useAddProductImage, useMakePrimaryImage, useRemoveProductImage } from "../hooks/useProductQueries";
import { LIMITS } from "../config/productOptions";

/**
 * Product images.
 *   productId ho (edit): chunte hi upload, mukhya banana, hatana (turant)
 *   productId na ho (naya): files yaad rakho (pending), save ke baad upload
 */
export default function ProductImagesEditor({ productId, images = [], pending = [], onPendingChange }) {
  const { t } = useI18n();
  const notify = useNotify();
  const add = useAddProductImage();
  const remove = useRemoveProductImage();
  const primary = useMakePrimaryImage();
  const busy = add.isPending || remove.isPending || primary.isPending;

  // Pending files ke preview (browser memory; badalne par chhodo)
  const previews = useMemo(() => pending.map((f) => URL.createObjectURL(f)), [pending]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const tiles = productId
    ? images.map((img, i) => ({ key: img.id, url: img.url, id: img.id, primary: i === 0, license: img.license, generated: img.generated }))
    : previews.map((url, i) => ({ key: url, url, index: i, primary: i === 0 }));
  const total = tiles.length;

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">
        {t("products.form.imagesHint", { max: LIMITS.images })} {!productId && pending.length > 0 && t("products.form.imagesPending")}
      </p>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {tiles.map((tile) => (
          <li key={tile.key} className="group relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- upload/preview image */}
            <img
              src={tile.url}
              alt=""
              title={tile.license ? t("products.photos.licenseTip", { license: tile.license }) : undefined}
              className="aspect-square w-full rounded-theme border border-border bg-surface object-cover"
            />
            {tile.generated && (
              <span className="absolute bottom-9 left-1 rounded-full bg-surface/90 px-2 py-0.5 text-[10px] font-semibold text-muted">
                {t("products.photos.illustration")}
              </span>
            )}
            {tile.primary && (
              <span className="absolute left-1 top-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                {t("products.form.primary")}
              </span>
            )}
            <div className="mt-1 flex justify-center gap-1">
              {!tile.primary && productId && (
                <Button
                  size="icon"
                  variant="ghost"
                  icon="star"
                  aria-label={t("products.form.makePrimary")}
                  disabled={busy}
                  onClick={() => primary.mutate({ id: productId, imageId: tile.id }, { onError: notify.error })}
                />
              )}
              <Button
                size="icon"
                variant="ghost"
                icon="trash"
                aria-label={t("products.form.removeImage")}
                disabled={busy}
                className="text-danger"
                onClick={() =>
                  productId
                    ? remove.mutate({ id: productId, imageId: tile.id }, { onError: notify.error })
                    : onPendingChange(pending.filter((_, j) => j !== tile.index))
                }
              />
            </div>
          </li>
        ))}
      </ul>
      {total < LIMITS.images && (
        <ImagePicker
          icon="imagePlus"
          loading={add.isPending}
          disabled={busy}
          onSelect={(file) =>
            productId ? add.mutate({ id: productId, file }, { onError: notify.error }) : onPendingChange([...pending, file])
          }
        >
          {t("products.form.addImage")}
        </ImagePicker>
      )}
    </div>
  );
}
