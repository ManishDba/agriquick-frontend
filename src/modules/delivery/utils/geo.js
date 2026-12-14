// Do GPS points ki seedhi doori (km). Koi bhi na ho to null.
export const distanceKm = (a, b) => {
  if (!a || !b) return null;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

/** Browser GPS se point (backend ke format mein). Error: code "unsupported" | "denied" | "unavailable" | "timeout" */
export const toPoint = (pos) => ({
  lat: Math.round(pos.coords.latitude * 1e6) / 1e6,
  lng: Math.round(pos.coords.longitude * 1e6) / 1e6,
  accuracy: pos.coords.accuracy != null ? Math.min(100_000, Math.round(pos.coords.accuracy)) : null,
  heading: Number.isFinite(pos.coords.heading) ? Math.round(pos.coords.heading) : null,
  speed: Number.isFinite(pos.coords.speed) && pos.coords.speed >= 0 ? Math.min(100, pos.coords.speed) : null,
});

export const geoErrorCode = (err) => (err?.code === 1 ? "denied" : err?.code === 3 ? "timeout" : "unavailable");

export const currentPosition = () =>
  new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return reject(Object.assign(new Error("unsupported"), { geo: "unsupported" }));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(toPoint(pos)),
      (err) => reject(Object.assign(new Error(err.message), { geo: geoErrorCode(err) })),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 }
    );
  });
