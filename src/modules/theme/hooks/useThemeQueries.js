"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as themeService from "../services/theme.service";

// Theme ka server data (TanStack Query). Kuch bhi save -> "theme" cache taaza,
// isliye dikhne wali theme (ThemeSync) turant badal jaati hai.

const targetKey = (target) => (target === "platform" ? "platform" : `shop-${target.shopId}`);

export const themeKeys = {
  all: ["theme"],
  effective: (shopId) => ["theme", "effective", shopId ?? "none"],
  settings: (target) => ["theme", "settings", targetKey(target)],
};

export const useEffectiveTheme = (shopId, { enabled = true } = {}) =>
  useQuery({
    queryKey: themeKeys.effective(shopId),
    queryFn: () => themeService.getEffectiveTheme(shopId),
    enabled,
    staleTime: 5 * 60_000,
  });

export const useThemeSettings = (target) =>
  useQuery({ queryKey: themeKeys.settings(target), queryFn: () => themeService.getThemeSettings(target) });

const useThemeMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data, variables) => {
      // Server ka jawab hi naya saved data hai: cache mein seedha rakho, dikhne wali theme dobara laao
      queryClient.setQueryData(themeKeys.settings(variables.target), data);
      queryClient.invalidateQueries({ queryKey: ["theme", "effective"] });
    },
  });
};

export const useSaveTheme = () => useThemeMutation(({ target, data }) => themeService.saveThemeSettings(target, data));
export const useResetTheme = () => useThemeMutation(({ target }) => themeService.resetThemeSettings(target));
export const useUploadThemeAsset = () =>
  useThemeMutation(({ target, kind, file }) => themeService.uploadThemeAsset(target, kind, file));
export const useRemoveThemeAsset = () =>
  useThemeMutation(({ target, kind }) => themeService.removeThemeAsset(target, kind));
