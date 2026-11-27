import type { NextConfig } from "next";

/**
 * Static export: the whole app is plain files, so a service worker can
 * precache all of it and the app runs fully offline on a phone.
 * (Server routes, e.g. for the optional AI coach, will need a separate
 * function host later. See README.)
 */
const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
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
