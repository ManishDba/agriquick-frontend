"use client";

import { useSyncExternalStore } from "react";
import { installStore } from "./installStore";

/** -> { mode: "prompt" | "ios" | "installed" | "none", install } */
export default function useInstall() {
  const mode = useSyncExternalStore(installStore.subscribe, installStore.getSnapshot, installStore.getServerSnapshot);
  return { mode, install: installStore.install };
}
