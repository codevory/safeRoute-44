import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const configuredApiUrl = process.env.API_URL;
    if (!configuredApiUrl) {
      throw new Error("Missing API_URL environment variable");
    }
    const backendUrl = new URL(configuredApiUrl);
    if (backendUrl.pathname !== "/" || backendUrl.search || backendUrl.hash) {
      throw new Error("API_URL must be the backend origin without a path");
    }

    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl.origin}/:path*`,
      },
    ];
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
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
