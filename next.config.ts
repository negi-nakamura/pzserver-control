import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@azure/identity", "@azure/arm-containerinstance"],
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
