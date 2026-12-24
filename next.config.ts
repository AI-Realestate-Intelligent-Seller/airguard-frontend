import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the dev client to connect when the site is opened via IPv4 loopback.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  // 90 for product shots that must stay crisp (the hero ring)
  images: { qualities: [75, 90] },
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
