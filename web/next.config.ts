import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

// Sirf "next dev" ke liye: phone isi computer ke WiFi address se web kholta hai, warna buttons nahi chalte.
const wifiAddresses = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((a) => a.family === "IPv4" && !a.internal)
  .map((a) => a.address);

const nextConfig: NextConfig = {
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
