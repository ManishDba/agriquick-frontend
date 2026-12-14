"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { useI18n } from "@/i18n";

// Interactive map (Leaflet + OpenStreetMap; koi API key nahi). Tiles .env se badal sakte hain:
//   NEXT_PUBLIC_MAP_TILE_URL, NEXT_PUBLIC_MAP_ATTRIBUTION
// Partner: bhara gola (primary; purani location ho to dhundla), raasta: 2px line, ghar: accent gola.
// Pehli baar sab points par fit; uske baad user ka zoom / pan nahi chhedte ("Beech mein laao" se phir fit).
const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const cssVar = (name, fallback) => (typeof window === "undefined" ? fallback : getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback);

export default function DeliveryMap({ live, trail = [], drop, height = 320 }) {
  const { t } = useI18n();
  const boxRef = useRef(null);
  const mapRef = useRef(null); // { L, map, layer, fitted }
  const [ready, setReady] = useState(false);

  // Map ek baar banao (Leaflet window maangta hai: sirf browser mein)
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then(({ default: L }) => {
      if (cancelled || !boxRef.current || mapRef.current) return;
      const map = L.map(boxRef.current, { zoomControl: true, attributionControl: true }).setView([20.59, 78.96], 5);
      L.tileLayer(TILE_URL, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map);
      mapRef.current = { L, map, layer: L.layerGroup().addTo(map), fitted: false };
      setReady(true); // ab neeche wala effect markers banayega
    });
    return () => {
      cancelled = true;
      mapRef.current?.map.remove();
      mapRef.current = null;
    };
  }, []);

  const points = () => [...trail.map(([lat, lng]) => [lat, lng]), ...(live ? [[live.lat, live.lng]] : []), ...(drop ? [[drop.lat, drop.lng]] : [])];

  const fit = () => {
    const m = mapRef.current;
    const all = points();
    if (!m || !all.length) return;
    if (all.length === 1) m.map.setView(all[0], 15);
    else m.map.fitBounds(all, { padding: [32, 32], maxZoom: 16 });
    m.fitted = true;
  };

  const draw = () => {
    const m = mapRef.current;
    if (!m) return;
    const { L, layer } = m;
    const primary = cssVar("--aq-primary", "#176b3a");
    const accent = cssVar("--aq-accent", "#f5b82e");
    const surface = cssVar("--aq-surface", "#ffffff");
    const muted = cssVar("--aq-muted", "#3e4941");
    layer.clearLayers();
    if (trail.length > 1) L.polyline(trail, { color: primary, weight: 2, opacity: 0.75 }).addTo(layer);
    if (drop) {
      L.circleMarker([drop.lat, drop.lng], { radius: 9, color: surface, weight: 2, fillColor: accent, fillOpacity: 1 })
        .bindTooltip(t("delivery.track.map.drop"))
        .addTo(layer);
      if (drop.accuracy) L.circle([drop.lat, drop.lng], { radius: drop.accuracy, color: accent, weight: 1, fillOpacity: 0.08 }).addTo(layer);
    }
    if (live) {
      L.circleMarker([live.lat, live.lng], { radius: 10, color: surface, weight: 3, fillColor: live.stale ? muted : primary, fillOpacity: 1 })
        .bindTooltip(t(live.stale ? "delivery.track.map.partnerStale" : "delivery.track.map.partner"))
        .addTo(layer);
    }
    if (!m.fitted) fit();
  };

  // Map taiyar / data badla -> markers dobara (map wahi)
  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- draw har render ke taaze props padhta hai; sirf in badlaav par chalao
  }, [ready, live?.lat, live?.lng, live?.stale, drop?.lat, drop?.lng, drop?.accuracy, trail.length]);

  const has = Boolean(live || drop || trail.length);
  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-theme border border-border">
        <div ref={boxRef} style={{ height }} className="z-0 w-full bg-surface-muted" role="region" aria-label={t("delivery.track.map.label")} />
        {has && (
          <div className="absolute right-2 top-2 z-[400]">
            <Button size="sm" variant="secondary" icon="locate" onClick={fit}>
              {t("delivery.track.map.recenter")}
            </Button>
          </div>
        )}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label={t("delivery.track.map.legend")}>
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-3 rounded-full border-2 border-surface bg-primary ring-1 ring-border" aria-hidden />
          {t("delivery.track.map.partner")}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-primary" aria-hidden />
          {t("delivery.track.map.trail")}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-3 rounded-full border-2 border-surface bg-accent ring-1 ring-border" aria-hidden />
          {t("delivery.track.map.drop")}
        </li>
      </ul>
    </div>
  );
}
