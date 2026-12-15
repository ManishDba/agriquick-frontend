"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import * as cartService from "../services/cart.service";
import { guestCart, useGuestCartAll } from "../hooks/guestCart";

// Login hote hi guest (browser) cart account ki cart mein jod do - shop-wise, ek baar. Kuch na dikhe (sirf suchna).
// Sirf jinhe khareedne ki anumati (cart.manage); staff ka login guest cart nahi chhoota.
export default function GuestCartSync() {
  const { status, can } = useAuth();
  const all = useGuestCartAll();
  const queryClient = useQueryClient();
  const notify = useNotify();
  const { t } = useI18n();
  const running = useRef(false);
  const shops = Object.keys(all);

  useEffect(() => {
    if (status !== "authenticated" || !can("cart.manage") || !shops.length || running.current) return;
    running.current = true;
    (async () => {
      let added = 0;
      let skipped = 0;
      for (const shopId of shops) {
        try {
          const res = await cartService.mergeGuestCart({ shopId: Number(shopId), items: all[shopId] });
          added += res.cart.items.length;
          skipped += res.skipped.length;
          guestCart.clear({ shopId });
        } catch {
          // shop band / galti: guest cart rehne do, agli baar phir koshish
        }
      }
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      if (skipped) notify.error(t("cart.guest.mergedSome", { count: skipped }));
      else if (added) notify.success(t("cart.guest.merged"));
      running.current = false;
    })();
  }, [status, can, shops.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
