// Print hone wali QR plates banata hai (plates/*.pdf). Shakal wahi jo dashboard ke plate maker ki: web/lib/plate.ts
//   node web/scripts/plates.mjs https://<project>.vercel.app    sab plates, live address ke sath
//   node web/scripts/plates.mjs                                 sirf WiFi test wali. Web (3000) chal raha ho
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build } from "esbuild";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const WEB = join(ROOT, "web");
// web/lib/csv.ts bhi isi tarah band kar ke chalti hai
const bundled = async (contents) => (await build({ stdin: { contents, resolveDir: WEB, loader: "ts" }, bundle: true, write: false, format: "esm" })).outputFiles[0].text;
const { parseCsv } = await import(`data:text/javascript,${encodeURIComponent(await bundled('export { parseCsv } from "./lib/csv"'))}`);

const OUT = join(ROOT, "plates");
const site = process.argv[2]?.replace(/\/+$/, "");
if (site && !/^https:\/\/[^/]+$/.test(site)) throw new Error("Live address aise do: https://<project>.vercel.app");
const LIVE = site && `${site}/o/saylani`;
const wifi = Object.values(networkInterfaces()).flat().find((a) => a.family === "IPv4" && !a.internal)?.address;

// Sample points wahi jo database mein hain (api/src/sample-data.ts)
const sample = [...readFileSync(join(ROOT, "api/src/sample-data.ts"), "utf8").matchAll(/^\s+\["(PA-\d+)", "([^"]+)", "[a-z]+", [\d.]+, [\d.]+\],$/gm)].map(([, code, name]) => ({ code, name }));
// Saylani ke asli plants, wahi file jo npm run import-plants database mein dalta hai
const plants = parseCsv(readFileSync(join(ROOT, "data/saylani-plants.csv"), "utf8"));

const sets = [
  ...(LIVE ? [
    { file: "1-sample-plates-live", note: "Sample data, for testing. Opens the live website address.", site: LIVE, tag: "Sample: ", rows: sample },
    { file: "2-ro-plants-karachi", note: "Do not put up until the website is live.", site: LIVE, tag: "", rows: plants.filter((p) => p.city === "Karachi") },
    { file: "4-ro-plants-other-cities", note: "Do not put up until the website is live.", site: LIVE, tag: "", rows: plants.filter((p) => p.city !== "Karachi") },
  ] : []),
  ...(wifi ? [{ file: "3-wifi-test-plates", note: `WiFi test only. Works on the same WiFi while this computer (${wifi}) is running. Do not put up.`, site: `http://${wifi}:3000/o/saylani`, tag: "WiFi test: ", rows: sample }] : []),
];

const font = (family, path) => `@font-face{font-family:"${family}";font-weight:600;src:url(data:font/ttf;base64,${readFileSync(path).toString("base64")})}`;
const nastaliq = "/usr/share/fonts/truetype/noto/NotoNastaliqUrdu-Bold.ttf";
const css = `${font("DM Sans", join(ROOT, "node_modules/@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf"))}${font("Nastaliq", nastaliq)}
:root{--font-dm-sans:"DM Sans";--font-nastaliq:"Nastaliq"}
@page{size:A4 landscape;margin:0}
*{box-sizing:border-box}body{margin:0;font-family:"DM Sans"}
.sheet{width:297mm;height:209.5mm;break-after:page;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4mm}
.sheet:last-child{break-after:auto}
.pair{display:flex;gap:6mm}.plate{border:.3mm dashed #9AA3AD;line-height:0}.plate svg{width:135mm;height:180mm}
.note{font-size:9pt;color:#555}`;

const { outputFiles } = await build({
  stdin: { contents: `import { drawPlate } from "./lib/plate"; window.drawPlate = drawPlate;`, resolveDir: join(ROOT, "web"), loader: "ts" },
  bundle: true, write: false, format: "iife", alias: { "@paani/shared": join(ROOT, "packages/shared/src/index.ts") },
});

const work = mkdtempSync(join(tmpdir(), "plates-"));
await Promise.all(sets.map(async ({ file, note, site, tag, rows }) => {
  const plates = rows.map((r) => ({ link: `${site}/p/${r.code}`, code: r.code, name: tag + r.name, kind: "water_point", color: "#2459F2", words: "both", size: "a5" }));
  const page = join(work, `${file}.html`);
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><title>${file}</title><style>${css}</style><body><script>${outputFiles[0].text}</script><script>
(async () => {
  const plates = ${JSON.stringify(plates)};
  const svgs = [];
  for (const p of plates) svgs.push(await drawPlate(p));
  let html = "";
  for (let i = 0; i < svgs.length; i += 2) html += '<div class="sheet"><div class="pair">' + svgs.slice(i, i + 2).map((s) => '<div class="plate">' + s + '</div>').join("") + '</div><div class="note">${note} Cut on the dashed line.</div></div>';
  document.body.innerHTML = html;
})();</script>`);
  await promisify(execFile)("google-chrome", ["--headless", "--disable-gpu", `--user-data-dir=${join(work, `chrome-${file}`)}`, "--virtual-time-budget=60000", "--no-pdf-header-footer", `--print-to-pdf=${join(OUT, `${file}.pdf`)}`, `file://${page}`]);
  console.log(`${file}.pdf: ${plates.length} plates, ${plates[0].link}`);
}));
rmSync(work, { recursive: true, force: true });
