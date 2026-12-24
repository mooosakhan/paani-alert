import { textOn, type Kind } from "@paani/shared";
import qrcode from "qrcode-generator";

export type PlateWords = "en" | "ur" | "both";
export const PLATE_SIZES = { sticker: ["Sticker", 105, 140], a5: ["A5", 148, 197], a4: ["A4", 210, 280] } as const;
export type PlateSize = keyof typeof PLATE_SIZES;

const WORDS: Record<Kind, { en: [string, string]; ur: string }> = {
  water_point: { en: ["Tap broken?", "Scan to report it"], ur: "نل خراب ہے؟ اسکین کریں" },
  truck: { en: ["Truck problem?", "Scan to report it"], ur: "ٹینکر کا مسئلہ؟ اسکین کریں" },
};
const W = 900;
const H = 1200;

const safe = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// Likhai tasveer ban kar jati hai: print wali dukaan ke computer par hamara font na ho to bhi Urdu sahi rahe.
function words(text: string, size: number, color: string, family: string, maxWidth: number) {
  const scale = 3;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = (px: number) => `600 ${px * scale}px ${family}`;
  ctx.font = font(size);
  const fit = Math.min(1, (maxWidth * scale) / ctx.measureText(text).width);
  const px = size * fit;
  ctx.font = font(px);
  const width = Math.ceil(ctx.measureText(text).width / scale) + 24;
  const height = Math.ceil(px * 3.2); // Nastaliq upar neeche bohat jagah leta hai
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.font = font(px);
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  return { url: canvas.toDataURL("image/png"), width, height };
}

type Plate = { link: string; code: string; name: string; kind: Kind; color: string; words: PlateWords; size: PlateSize };

export async function drawPlate(p: Plate) {
  const css = getComputedStyle(document.documentElement);
  const latin = `${css.getPropertyValue("--font-dm-sans")}, Arial, sans-serif`;
  const urdu = `${css.getPropertyValue("--font-nastaliq")}, serif`;
  const text = WORDS[p.kind];
  await Promise.all([document.fonts.load(`600 40px ${latin}`), document.fonts.load(`600 40px ${urdu}`, text.ur)]).catch(() => {});

  const qr = qrcode(0, "M");
  qr.addData(p.link);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;

  // Urdu ke "ک" ka sira oopar jata hai: QR chhota, taake us ke neeche bhi 4 khane khali rahen
  const [side, top] = p.words === "en" ? [690, 105] : [620, 85];
  const place = (w: ReturnType<typeof words>, x: number, y: number) => `<image href="${w.url}" x="${x - w.width / 2}" y="${y - w.height / 2}" width="${w.width}" height="${w.height}"/>`;
  const line = (t: string, size: number, y: number, family: string, color = "#0D1430") => place(words(t, size, color, family, W - 120), W / 2, y);
  let body = "";
  if (p.words === "both") body = line(text.ur, 60, 888, urdu) + line(text.en[0], 64, 978, latin) + line(text.en[1], 40, 1036, latin);
  else if (p.words === "ur") body = line(text.ur, 84, 940, urdu);
  else body = line(text.en[0], 98, 900, latin) + line(text.en[1], 58, 995, latin);

  const on = textOn(p.color);
  const name = words(p.name, 40, on, latin, 560);
  const code = words(p.code, 40, on, latin, 220);
  const [, mmW, mmH] = PLATE_SIZES[p.size];
  // Safed kinara (quiet zone) kam az kam 4 khane: warna kuch phone scan nahi karte
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${mmW}mm" height="${mmH}mm" viewBox="0 0 ${W} ${H}"><title>${safe(p.name)} ${safe(p.code)}</title><rect width="${W}" height="${H}" fill="#fff"/><path transform="translate(${(W - side) / 2} ${top}) scale(${side / n})" d="${d}" fill="#0D1430" shape-rendering="crispEdges"/>${body}<rect y="1080" width="${W}" height="120" fill="${p.color}"/>${place(name, 48 + name.width / 2, 1140)}${place(code, W - 48 - code.width / 2, 1140)}</svg>`;
  return svg;
}

export const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export async function plateToPng(svg: string) {
  const image = new Image();
  image.src = svgUrl(svg);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = W * 2.5;
  canvas.height = H * 2.5;
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("png"))), "image/png"));
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
