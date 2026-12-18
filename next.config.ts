import type { NextConfig } from "next";

const devApiProxyOrigin = process.env.DEV_API_PROXY_URL?.replace(/\/$/, "");
const isProd = process.env.NODE_ENV === "production";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  isProd
    ? "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org https://*.tile.openstreetmap.org",
  "font-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), geolocation=(self), microphone=(), payment=(), usb=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
];

const NO_STORE_HEADERS = [
  { key: "Cache-Control", value: "no-store, private, max-age=0" },
];

const STATIC_ASSET_CACHE_HEADERS = [
  { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=31536000" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: SECURITY_HEADERS,
      },
      {
        source: "/images/:path*",
        headers: STATIC_ASSET_CACHE_HEADERS,
      },
      {
        source: "/demo-photos/:path*",
        headers: STATIC_ASSET_CACHE_HEADERS,
      },
      {
        source: "/icons/:path*",
        headers: STATIC_ASSET_CACHE_HEADERS,
      },
      {
        source: "/api/auth/:path*",
        headers: NO_STORE_HEADERS,
      },
      {
        source: "/api/clarifications/:path*",
        headers: NO_STORE_HEADERS,
      },
      {
        source: "/api/aid/claim",
        headers: NO_STORE_HEADERS,
      },
      {
        source: "/api/programs/:path*",
        headers: NO_STORE_HEADERS,
      },
      {
        source: "/api/scorecard",
        headers: NO_STORE_HEADERS,
      },
      {
        source: "/api/agencies",
        headers: NO_STORE_HEADERS,
      },
      {
        source: "/api/uploads/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
        ],
      },
    ];
  },
  async rewrites() {
    if (process.env.NODE_ENV === "production" || !devApiProxyOrigin) {
      return [];
    }
    return {
      beforeFiles: [
        {
          source: "/api/:path*",
          destination: `${devApiProxyOrigin}/api/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
