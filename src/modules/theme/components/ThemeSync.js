"use client";

import { useEffect } from "react";
import { useAuth } from "@/modules/auth";
import { useTheme } from "@/theme/ThemeProvider";
import { isFeatureEnabled } from "@/config/features";
import { useEffectiveTheme } from "../hooks/useThemeQueries";

const SITE_SHOP_ID = process.env.NEXT_PUBLIC_SHOP_ID ? Number(process.env.NEXT_PUBLIC_SHOP_ID) : null;

/**
 * Kaunsi theme dikhe:
 *   platform admin           -> platform theme (kisi shop ki nahi)
 *   shop staff               -> apni shop ki theme
 *   customer / bina login    -> website wali shop (NEXT_PUBLIC_SHOP_ID) ki theme
 * Kuch render nahi karta; sirf ThemeProvider ko theme deta hai.
 */
export default function ThemeSync() {
  const { status, user } = useAuth();
  const { setThemeOverrides } = useTheme();
  const enabled = isFeatureEnabled("theme") && status !== "loading";

  const scope = user?.role?.scope;
  const shopId = scope === "platform" ? null : scope === "shop" ? user.shopId : SITE_SHOP_ID;

  const { data } = useEffectiveTheme(shopId, { enabled });

  useEffect(() => {
    if (data?.theme) setThemeOverrides(data.theme);
  }, [data, setThemeOverrides]);

  return null;
}
