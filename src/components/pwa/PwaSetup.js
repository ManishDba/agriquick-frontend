"use client";

import { useEffect } from "react";

// Service worker sirf production build mein (dev mein purani files cache hokar hot-reload na bigde).
export default function PwaSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* bina service worker bhi app chalta hai */
    });
  }, []);
  return null;
}
