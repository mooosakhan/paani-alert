import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

// Sirf "next dev" ke liye: phone isi computer ke WiFi address se web kholta hai, warna buttons nahi chalte.
const wifiAddresses = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((a) => a.family === "IPv4" && !a.internal)
  .map((a) => a.address);

const nextConfig: NextConfig = {
  // Sirf AWS wale build ke liye (deploy/aws.sh): server par poora node_modules nahi bhejna parta.
  output: process.env.STANDALONE ? "standalone" : undefined,
  allowedDevOrigins: wifiAddresses,
  transpilePackages: ["@paani/shared"],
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
