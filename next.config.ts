import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (`node .next/standalone/server.js`).
  output: "standalone",
  experimental: {
    // Image uploads go through Server Actions; the 1 MB default is below our 5 MB image limit.
    serverActions: { bodySizeLimit: "6mb" },
  },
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
