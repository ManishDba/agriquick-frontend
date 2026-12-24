// PWA: mobile / tablet par "Install" -> home screen se app jaisa (bina browser bar). Icons: scripts/make-pwa-icons.mjs
export default function manifest() {
  return {
    id: "/",
    name: "AgriQuick - Khad, Beej, Pesticides",
    short_name: "AgriQuick",
    description: "Khad, beej aur keetnashak, ek bharosemand dukaan",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFFFF", // Android ka apna splash: logo safed par, phir hamara (components/pwa/splash.js)
    theme_color: "#176B3A",
    lang: "hi-IN",
    categories: ["shopping", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Shop", url: "/dashboard/catalog", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My orders", url: "/dashboard/orders", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
