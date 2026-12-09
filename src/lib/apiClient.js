// Saare modules backend se baat isi ek client se karte hain.
// Base URL aur shop id ek jagah se aate hain. Badalna ho to sirf yahan.

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const SHOP_ID = process.env.NEXT_PUBLIC_SHOP_ID;

export async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(SHOP_ID ? { "x-shop-id": SHOP_ID } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  get: (path) => apiRequest(path),
  post: (path, body) => apiRequest(path, { method: "POST", body: JSON.stringify(body) }),
  put: (path, body) => apiRequest(path, { method: "PUT", body: JSON.stringify(body) }),
  delete: (path) => apiRequest(path, { method: "DELETE" }),
};
