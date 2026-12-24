import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["test/**/*.test.ts"], env: { RATE_LIMIT: "off" }, hookTimeout: 30_000 } });
