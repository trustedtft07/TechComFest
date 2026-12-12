import type { NextConfig } from "next";

const devApiProxyOrigin = process.env.DEV_API_PROXY_URL?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    unoptimized: true,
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
