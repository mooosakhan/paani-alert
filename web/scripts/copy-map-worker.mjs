// MapLibre ka worker alag file se chalta hai aur Turbopack use bundle nahi karta.
// Is liye dev aur build se pehle package se public/ mein copy hota hai (git mein nahi).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const from = dirname(createRequire(import.meta.url).resolve("maplibre-gl/package.json"));
const to = new URL("../public/maplibre/", import.meta.url).pathname;
mkdirSync(to, { recursive: true });
for (const file of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) copyFileSync(join(from, "dist", file), join(to, file));
