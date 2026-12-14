"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { sendLocation } from "../services/delivery.service";
import { LOCATION_PING_MS } from "../config/deliveryOptions";
import { geoErrorCode, toPoint } from "../utils/geo";

/**
 * Partner ki live GPS (sirf jab enabled = sahmati + chal rahi delivery, aur ye page khula ho).
 * watchPosition se taaza point; har LOCATION_PING_MS par backend ko (tab chhupa ho to nahi).
 * state: "off" | "locating" | "sharing" | "denied" | "unavailable" | "timeout" | "unsupported" | "error"
 * latest: ref (aakhri point) - kadam ke saath bhi bhejne ke liye.
 */
export default function useLiveLocation(enabled) {
  const queryClient = useQueryClient();
  const [geo, setGeo] = useState(null);
  const [lastSentAt, setLastSentAt] = useState(null);
  const latest = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    if (!navigator.geolocation) {
      Promise.resolve().then(() => setGeo("unsupported"));
      return undefined;
    }
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        latest.current = toPoint(pos);
        setGeo("sharing");
      },
      (err) => setGeo(geoErrorCode(err)),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 }
    );
    const send = async () => {
      if (!latest.current || document.hidden) return;
      try {
        const res = await sendLocation(latest.current);
        if (res.saved) {
          setLastSentAt(new Date());
          queryClient.invalidateQueries({ queryKey: ["delivery", "tracking"] });
        }
      } catch {
        setGeo("error"); // agli baar phir koshish (watch chalu hai)
      }
    };
    const first = setTimeout(send, 3_000);
    const timer = setInterval(send, LOCATION_PING_MS);
    return () => {
      navigator.geolocation.clearWatch(watch);
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [enabled, queryClient]);

  return { state: enabled ? geo || "locating" : "off", lastSentAt, latest };
}
