// Saare modules backend se baat isi ek client se karte hain.
// Base URL aur shop id ek jagah se aate hain. Badalna ho to sirf yahan.

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const SHOP_ID = process.env.NEXT_PUBLIC_SHOP_ID;

// Backend error ki poori jaankari. code + params se UI Hindi/English message
// dikhata hai (useI18n().tError(err)); message English fallback hai.
export class ApiError extends Error {
  constructor(message, { status, code, params, errors, retryAfter } = {}) {
    super(message);
    this.status = status;
    this.code = code || null;
    this.params = params || null;
    this.errors = errors || null;
    this.retryAfter = retryAfter || null;
  }
}

/** fetch + login cookie + shop header (JSON aur file dono ke liye) */
async function send(path, options = {}) {
  // File upload (FormData): Content-Type browser khud lagata hai (boundary ke saath)
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = {
    ...(isForm ? {} : { "Content-Type": "application/json" }),
    ...(SHOP_ID ? { "x-shop-id": SHOP_ID } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      credentials: "include", // login cookie (httpOnly) saath bhejo
    });
  } catch {
    throw new ApiError("Cannot reach the server", { status: 0, code: "NETWORK_ERROR" });
  }

  return res;
}

/** Backend ki galti -> ApiError (code/params/errors ke saath) */
async function toApiError(res) {
  const data = await res.json().catch(() => ({}));
  return new ApiError(data.message || `Request failed (${res.status})`, {
    status: res.status,
    code: data.code,
    params: data.params,
    errors: data.errors,
    retryAfter: data.retryAfter || Number(res.headers.get("retry-after")) || null,
  });
}

export async function apiRequest(path, options = {}) {
  const res = await send(path, options);
  if (!res.ok) throw await toApiError(res);
  return res.json().catch(() => ({}));
}

/** File (jaise invoice PDF) -> Blob; galti JSON jaisi hi ApiError */
export async function apiBlob(path) {
  const res = await send(path);
  if (!res.ok) throw await toApiError(res);
  return res.blob();
}

export const api = {
  get: (path) => apiRequest(path),
  post: (path, body) => apiRequest(path, { method: "POST", body: JSON.stringify(body) }),
  put: (path, body) => apiRequest(path, { method: "PUT", body: JSON.stringify(body) }),
  patch: (path, body) => apiRequest(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (path) => apiRequest(path, { method: "DELETE" }),
  /** File lena (PDF): Blob */
  blob: (path) => apiBlob(path),
  /**
   * File bhejna (multipart): api.upload("/shops/1/logo", { logo: file })
   * Ek field mein kai files (array) aur text fields bhi: { photos: [f1, f2], note: "..." }. null / undefined chhod do.
   */
  upload: (path, parts, method = "POST") => {
    const form = new FormData();
    for (const [field, value] of Object.entries(parts)) {
      for (const item of Array.isArray(value) ? value : [value]) {
        if (item === undefined || item === null) continue;
        form.append(field, item instanceof Blob ? item : String(item));
      }
    }
    return apiRequest(path, { method, body: form });
  },
};
