// Live (Vercel): BACKEND_URL=https://<backend> aur NEXT_PUBLIC_API_URL=/api.
// Browser same domain ke /api ko bulata hai, Next use backend tak pahunchata hai:
// login cookie first-party rehti hai. Local mein BACKEND_URL khaali -> seedha localhost:5000.
const BACKEND_URL = (process.env.BACKEND_URL || "").replace(/\/+$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return BACKEND_URL ? [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }] : [];
  },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
