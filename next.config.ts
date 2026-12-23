import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // T100-R9: standalone output for the Docker image (T700)
  output: "standalone",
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
