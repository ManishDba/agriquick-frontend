"use client";

import { Button, ImagePicker, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useRemoveShopLogo, useUploadShopLogo } from "../hooks/useShopQueries";
import ShopAvatar from "./ShopAvatar";

/** Shop logo upload / badalna / hatana (shop page aur theme settings dono par) */
export default function LogoUploader({ shop, canEdit }) {
  const { t } = useI18n();
  const notify = useNotify();
  const upload = useUploadShopLogo();
  const remove = useRemoveShopLogo();
  const busy = upload.isPending || remove.isPending;

  return (
    <div className="flex items-center gap-4">
      <ShopAvatar shop={shop} size={72} />
      <div className="min-w-0 space-y-2">
        <p className="text-xs text-muted">{t("shops.logo.hint")}</p>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <ImagePicker
              loading={upload.isPending}
              disabled={busy}
              onSelect={(file) =>
                upload.mutate(
                  { id: shop.id, file },
                  { onSuccess: () => notify.success(t("shops.logo.uploaded")), onError: notify.error }
                )
              }
            >
              {shop.logoUrl ? t("shops.logo.change") : t("shops.logo.upload")}
            </ImagePicker>
            {shop.logoUrl && (
              <Button
                size="sm"
                variant="ghost"
                icon="trash"
                loading={remove.isPending}
                disabled={busy}
                onClick={() =>
                  remove.mutate(shop.id, { onSuccess: () => notify.success(t("shops.logo.removed")), onError: notify.error })
                }
              >
                {t("shops.logo.remove")}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
