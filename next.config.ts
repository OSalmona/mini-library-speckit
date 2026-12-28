import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // T100-R9: standalone output for the Docker image (T700)
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // Pages named page.e2e.tsx exist only in builds made for end-to-end tests.
  pageExtensions: [
    "tsx",
    "ts",
    "jsx",
    "js",
    ...(process.env.E2E === "1" ? ["e2e.tsx"] : []),
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
