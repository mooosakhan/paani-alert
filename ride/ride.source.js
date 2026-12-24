import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import qrcode from 'qrcode-generator';
window.PaaniQR = (text) => { const q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return { n, d }; };

const PX = 58, PZ = 46, NX = 7, NZ = 6, RW = 13, SW = 3;      // road pitch, count, road and pavement width
const BLUE = 0x2459f2, NAVY = 0x0a2590, RED = 0xd91c33, AMB = 0xe0a100, TEAL = 0x168f9e;
const X0 = -(NX - 1) * PX / 2, Z0 = -(NZ - 1) * PZ / 2;
const roadX = (i) => X0 + i * PX, roadZ = (j) => Z0 + j * PZ;
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// each point sits on the north pavement of road j, in the block between road i and i+1
const POINTS = [
  { id: 'PA-001', name: 'Korangi Point 1', i: 2, j: 3, s: 'repair', text: 'One tap leaking. Technician on the way, 71 hours left.' },
  { id: 'PA-005', name: 'Orangi Point', i: 0, j: 1, s: 'broken', text: 'No water. 11 people have confirmed it, 18 hours late.' },
  { id: 'PA-009', name: 'Nazimabad Point', i: 3, j: 1, s: 'ok', text: 'All four taps are running.' },
  { id: 'PA-010', name: 'Gulshan Point', i: 5, j: 2, s: 'ok', text: 'All four taps are running.' },
  { id: 'PA-007', name: 'Landhi Point', i: 4, j: 4, s: 'ok', text: 'All four taps are running.' },
];
POINTS.forEach((p) => { p.x = roadX(p.i) + PX / 2; p.z = roadZ(p.j) - RW / 2 - 2.1; p.rz = roadZ(p.j); });
window.PaaniRidePoints = POINTS.map(({ id, name, s, text }) => ({ id, name, s, text }));

function canvasTex(w, h, f, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const std = (o) => new T.MeshStandardMaterial(o);

function boxUV(w, h, d, x, y, z, su, sv, col) {
  const g = new T.BoxGeometry(w, h, d); const uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); const a = nx > .5 ? d : w; if (ny > .5) uv.setXY(i, .02, .02); else uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(a / su)), uv.getY(i) * Math.max(1, Math.round(h / sv))); }
  g.translate(x, y + h / 2, z); const c = new T.Color(col), a = new Float32Array(uv.count * 3); for (let i = 0; i < uv.count; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
}
const solid = (w, h, d, x, y, z, col) => boxUV(w, h, d, x, y, z, 1e9, 1e9, col);
function tint(g, col) { if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, c = new T.Color(col), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }

function buildTown(scene) {
  const r = rng(77), solids = [];
  const W = (NX - 1) * PX + 260, D = (NZ - 1) * PZ + 260;
  const ground = new T.Mesh(new T.PlaneGeometry(W, D), std({ color: 0xc9cfdd, roughness: .95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // sea to the south
  const seaZ = roadZ(NZ - 1) + 27; const sea = new T.Mesh(new T.PlaneGeometry(900, 500), std({ color: 0x1642d8, roughness: .12, metalness: .25 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, .06, seaZ + 250); scene.add(sea);
  const wall = new T.Mesh(new T.BoxGeometry(900, 1.1, 1), std({ color: 0xf4f6fc })); wall.position.set(0, .55, seaZ); wall.castShadow = wall.receiveShadow = true; scene.add(wall);
  const flat = [], b = [], shop = [], misc = [], dash = [];
  const LX = (NX - 1) * PX + RW, LZ = (NZ - 1) * PZ + RW;
  const road = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#8b94ab'; c.fillRect(0, 0, w, h); const q = rng(9); for (let i = 0; i < 260; i++) { c.fillStyle = q() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,30,.05)'; c.fillRect(q() * w, q() * h, 2, 2); } }, 130, 130);
  const rd = new T.Mesh(new T.PlaneGeometry(LX, LZ), std({ map: road, roughness: .95 })); rd.rotation.x = -Math.PI / 2; rd.position.y = .02; rd.receiveShadow = true; scene.add(rd);
  for (let i = 0; i < NX; i++) for (let z = -LZ / 2 + 4; z < LZ / 2; z += 7) { if (Math.abs(((z - Z0 + PZ * 50) % PZ + PZ) % PZ - PZ / 2) < PZ / 2 - RW / 2 - 1) dash.push(solid(.22, .02, 3, roadX(i), .025, z, 0xffffff)); }
  for (let j = 0; j < NZ; j++) for (let x = -LX / 2 + 4; x < LX / 2; x += 7) { if (Math.abs(((x - X0 + PX * 50) % PX + PX) % PX - PX / 2) < PX / 2 - RW / 2 - 1) dash.push(solid(3, .02, .22, x, .025, roadZ(j), 0xffffff)); }
  // zebra crossings
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) for (let k = -5; k <= 5; k += 1.25) { if (i < NX - 1) dash.push(solid(2.2, .02, .6, roadX(i) + RW / 2 + 1.4, .03, roadZ(j) + k, 0xffffff)); if (j < NZ - 1) dash.push(solid(.6, .02, 2.2, roadX(i) + k, .03, roadZ(j) + RW / 2 + 1.4, 0xffffff)); }
  const tones = [0xffffff, 0xfbf1de, 0xf4e6cf, 0xf6f4ef, 0xe6edfb], shut = [BLUE, TEAL, 0x6f93f7, NAVY, 0xb9c8ec];
  const block = (cx, cz, w, d, park, pt) => {
    flat.push(solid(w, .16, d, cx, .02, cz, 0xece8df));
    if (park) { flat.push(solid(w - 5, .1, d - 5, cx, .16, cz, 0x86c19c)); for (let k = 0; k < 16; k++) tree(cx + (r() - .5) * (w - 9), cz + (r() - .5) * (d - 9), 1 + r() * .6); return; }
    const iw = w - SW * 2, id = d - SW * 2, n = 4, row = id / 2;
    for (let s = 0; s < 2; s++) { let x = cx - iw / 2; const ws = []; let sum = 0; for (let k = 0; k < n; k++) { const v = .7 + r() * .6; ws.push(v); sum += v; }
      for (let k = 0; k < n; k++) { const bw = ws[k] / sum * iw, bx = x + bw / 2; x += bw; const h = 6.6 + Math.floor(r() * 5) * 3.3 * (r() > .3 ? 1 : .4), bd = row - .2 - r() * .6; const bz = cz + (s ? 1 : -1) * (row / 2);
        if (pt && s === 1 && Math.abs(bx - pt.x) < bw / 2 + 6) { b.push(boxUV(bw - .15, 5.2, bd - 6, bx, .16, bz - 3, 2.6, 3.3, tones[1])); continue; }
        b.push(boxUV(bw - .15, h, bd, bx, 3.4, bz, 2.6, 3.3, tones[Math.floor(r() * 5)]));
        shop.push(solid(bw - .15, 3.3, bd, bx, .12, bz, 0xf1f4fc));
        const fz = bz + (s ? 1 : -1) * (bd / 2 + .04); const m = Math.max(1, Math.round(bw / 4.2)); const col = shut[Math.floor(r() * 5)];
        for (let q = 0; q < m; q++) misc.push(solid(bw / m - .9, 2.4, .1, bx - bw / 2 + bw / m * (q + .5), .16, fz, r() > .55 ? col : 0x33406b));
        if (r() > .45) misc.push(solid(bw - .8, .14, 1.7, bx, 2.95, fz + (s ? .8 : -.8), col));
        misc.push(solid(bw - .15, .5, .16, bx, h + 3.4, bz + (s ? 1 : -1) * (bd / 2 - .08), 0xf8faff));
        if (r() > .35) { const g = tint(new T.CylinderGeometry(.85, .85, 1.5, 16), BLUE); g.translate(bx + (r() - .5) * bw * .4, h + 4.15, bz); misc.push(g); }
        if (r() > .6) misc.push(solid(2.4, 2.2, 2.4, bx - bw * .2, h + 3.4, bz - 1, 0xeef2fb));
      } }
    solids.push([cx - iw / 2, cx + iw / 2, cz - id / 2, cz + id / 2]);
    for (let k = -1; k <= 1; k += 2) { if (r() > .35) tree(cx + k * (w / 2 - 1.3), cz + (r() - .5) * d * .6, .8); if (r() > .4 && !(pt && k === 1)) tree(cx + (r() - .5) * w * .7, cz + k * (d / 2 - 1.3), .8); }
  };
  const trunk = [], leaf = [];
  function tree(x, z, s) { if (POINTS.some((p) => Math.hypot(p.x - x, p.z - z) < 9)) return; const g = tint(new T.CylinderGeometry(.13 * s, .2 * s, 2.3 * s, 7), 0x8d7a70); g.translate(x, 1.2 * s, z); trunk.push(g); for (let k = 0; k < 3; k++) { const l = tint(new T.IcosahedronGeometry((1.35 - k * .22) * s, 1), [0x4b9a5f, 0x63ad6c, 0x3d8a57][k]); l.translate(x + (r() - .5) * s, (2.7 + k * .72) * s, z + (r() - .5) * s); leaf.push(l); } }
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ; j++) { // block north of road j
    const pt = POINTS.find((p) => p.i === i && p.j === j); const d = PZ - RW; if (j === 0) { block(roadX(i) + PX / 2, roadZ(0) - PZ / 2, PX - RW, d, false, pt); continue; }
    block(roadX(i) + PX / 2, roadZ(j) - PZ / 2, PX - RW, d, (i === 1 && j === 2) || (i === 4 && j === 3), pt); }
  for (let j = 0; j <= NZ - 1; j++) for (const s of [-1, 1]) block(s * (LX / 2 + 20), roadZ(j) - PZ / 2, 40, PZ - RW, false);
  // sea promenade
  flat.push(solid(LX, .16, 18, 0, .02, roadZ(NZ - 1) + RW / 2 + 10.5, 0xf0ebe0)); for (let x = -LX / 2 + 8; x < LX / 2; x += 13) tree(x, roadZ(NZ - 1) + RW / 2 + 5, .9);
  // lamps
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ; j++) { const x = roadX(i) + PX / 2 + 13, z = roadZ(j) - RW / 2 - .6; misc.push(solid(.14, 6, .14, x, .1, z, 0x3a477a), solid(.14, .12, 2.4, x, 6, z + 1.1, 0x3a477a), solid(.34, .12, .8, x, 5.9, z + 2.2, 0xffffff)); }
  // parked rickshaws
  const rick = (x, z, a, col) => { const p = [solid(1.25, .75, 2.3, 0, .35, 0, col), solid(1.3, .12, 1.7, 0, 1.75, -.25, NAVY), solid(.08, .75, .08, .55, 1.05, .5, NAVY), solid(.08, .75, .08, -.55, 1.05, .5, NAVY), solid(1.2, .7, .08, 0, 1.08, -1, col)]; [[0, .95], [.5, -.75], [-.5, -.75]].forEach(([wx, wz]) => { const g = tint(new T.CylinderGeometry(.3, .3, .16, 14), 0x1b2140); g.rotateZ(Math.PI / 2); g.translate(wx, .3, wz); p.push(g); }); p.forEach((g) => { g.rotateY(a); g.translate(x, 0, z); misc.push(g); }); solids.push([x - 1.1, x + 1.1, z - 1.1, z + 1.1]); };
  for (let k = 0; k < 20; k++) { const i = Math.floor(r() * (NX - 1)), j = Math.floor(r() * NZ), x = roadX(i) + PX / 2 + (r() - .5) * 26; if (POINTS.some((p) => p.j === j && Math.abs(p.x - x) < 9)) continue; rick(x, roadZ(j) + (r() > .5 ? 1 : -1) * (RW / 2 - 1), Math.PI / 2, r() > .4 ? 0x2f9e8f : 0xf0b429); }
  const win = canvasTex(128, 160, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#d7dff2'; c.fillRect(0, h - 10, w, 10); c.fillStyle = '#5f82e6'; c.fillRect(30, 40, 68, 78); c.fillStyle = '#9db8fa'; c.fillRect(30, 40, 68, 30); c.fillStyle = '#f4f7ff'; c.fillRect(61, 40, 6, 78); c.fillStyle = '#c5d0ea'; c.fillRect(22, 118, 84, 8); });
  const add = (gs, m, cast = true) => { const l = gs.map((g) => (g.index ? g.toNonIndexed() : g)); const me = new T.Mesh(mergeGeometries(l), m); me.castShadow = cast; me.receiveShadow = true; scene.add(me); return me; };
  const vc = std({ vertexColors: true, roughness: .85 });
  add(flat, vc, false); add(dash, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .75 }), false); add(b, std({ map: win, vertexColors: true, roughness: .8 })); add(shop, vc); add(misc, vc); add(trunk, vc); add(leaf, std({ vertexColors: true, roughness: 1, flatShading: true }));
  return solids;
}

function kashi(c, S) { c.fillStyle = '#f0f4fa'; c.fillRect(0, 0, S, S); const st = (x, y, R, q, n, a, f) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 2 * n; i++) { const t = a + i * Math.PI / n, k = i % 2 ? q : R; c.lineTo(x + Math.cos(t) * k, y + Math.sin(t) * k); } c.fill(); }; for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S]]) { st(x, y, S * .4, S * .27, 8, .39, '#2459f2'); st(x, y, S * .3, S * .19, 8, .39, '#f0f4fa'); st(x, y, S * .2, S * .13, 8, 0, '#1c96b2'); } st(S / 2, S / 2, S * .47, S * .3, 8, 0, '#0a2590'); st(S / 2, S / 2, S * .41, S * .26, 8, 0, '#f0f4fa'); st(S / 2, S / 2, S * .36, S * .22, 8, 0, '#2459f2'); st(S / 2, S / 2, S * .22, S * .13, 8, .39, '#f0f4fa'); }

function buildPoints(scene) {
  const tile = (rx, ry) => canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#1642d8'; c.fillRect(0, 0, w, h); const q = rng(5); for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { c.fillStyle = ['#2459f2', '#2459f2', '#3a6cf5', '#1f52e8'][Math.floor(q() * 4)]; c.fillRect(x * 64 + (y % 2) * 32 + 1.5, y * 32 + 1.5, 61, 29); } }, rx, ry);
  const mt = std({ map: tile(3, 3), roughness: .18, metalness: .05 }), mk = std({ map: canvasTex(256, 256, (c, w) => kashi(c, w), 9, 1), roughness: .25 }), steel = std({ color: 0xdfe5ee, metalness: .85, roughness: .25 }), white = std({ color: 0xffffff, roughness: .6 });
  POINTS.forEach((p) => {
    const g = new T.Group(); g.position.set(p.x, .16, p.z);
    const m = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    m(new T.BoxGeometry(9, 3.1, .3), mt, 0, 1.55, -.8); m(new T.BoxGeometry(9, .8, .34), mk, 0, 3.4, -.8); m(new T.BoxGeometry(9.8, .22, 3.6), white, 0, 3.95, .3); m(new T.BoxGeometry(.2, 3.9, .2), white, -4.6, 1.95, 1.7); m(new T.BoxGeometry(.2, 3.9, .2), white, 4.6, 1.95, 1.7);
    m(new T.BoxGeometry(8.2, .5, .8), steel, 0, .55, -.2);
    for (let k = 0; k < 4; k++) { const x = -2.9 + k * 1.93, bad = k === 2 && p.s !== 'ok', dry = p.s === 'broken'; m(new T.CylinderGeometry(.07, .07, .4, 12), steel, x, 1.75, -.45, Math.PI / 2); m(new T.TorusGeometry(.14, .06, 10, 16, Math.PI / 2), steel, x, 1.61, -.26, 0, -Math.PI / 2, 0); m(new T.BoxGeometry(.5, .06, .1), std({ color: bad || dry ? RED : 0xdfe5ee, metalness: bad || dry ? 0 : .8, roughness: .3 }), x, 1.95, -.4); if (!bad && !dry) m(new T.CylinderGeometry(.028, .02, .85, 8), new T.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: .8, roughness: .1 }), x, 1.18, -.12); }
    const col = { ok: BLUE, repair: AMB, broken: RED }[p.s]; const pts = []; [[0, 0], [.18, .5], [.5, 1.2], [.68, 1.8], [.6, 2.3], [.35, 2.65], [0, 2.78]].forEach(([a, b]) => pts.push(new T.Vector2(a, b)));
    const drop = m(new T.LatheGeometry(new T.SplineCurve(pts).getPoints(40), 40), std({ color: col, roughness: .2, emissive: col, emissiveIntensity: .25 }), 0, 5.6, .4); drop.scale.setScalar(1.25); p.marker = drop;
    const ring = new T.Mesh(new T.RingGeometry(3.42, 3.6, 72), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .8 })); ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, .05, p.rz - 1.2); ring.scale.set(1.5, 1, 1); scene.add(ring);
    scene.add(g);
  });
}

function buildBike() {
  const root = new T.Group(), lean = new T.Group(); root.add(lean); const M = (c, r = .5, me = 0) => std({ color: c, roughness: r, metalness: me }); const paint = M(BLUE, .25, .1), dark = M(0x1a2146, .6), steel = M(0xd9e0ec, .25, .8), skin = M(0x9c6b4c, .8), shirt = M(0xffffff, .8), jean = M(NAVY, .85), red = M(RED, .4);
  const add = (p, g, m) => { const o = new T.Mesh(g, m); o.castShadow = true; p.add(o); return o; };
  const seg = (p, a, b, r, m) => { const v = new T.Vector3().subVectors(b, a); const o = add(p, new T.CapsuleGeometry(r, Math.max(.01, v.length()), 6, 12), m); o.position.copy(a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()); return o; }; const V = (x, y, z) => new T.Vector3(x, y, z);
  const wheel = (p) => { const w = new T.Group(); const t = add(w, new T.TorusGeometry(.36, .034, 12, 44), dark); t.rotation.y = Math.PI / 2; const rim = add(w, new T.TorusGeometry(.325, .012, 8, 44), steel); rim.rotation.y = Math.PI / 2; for (let k = 0; k < 9; k++) { const s = add(w, new T.CylinderGeometry(.004, .004, .65, 4), steel); s.rotation.x = k * Math.PI / 9; } p.add(w); return w; };
  const rear = wheel(lean); rear.position.set(0, .36, -.52); const fork = new T.Group(); fork.position.set(0, .82, .42); lean.add(fork); const front = wheel(fork); front.position.set(0, -.46, .14);
  const BB = V(0, .34, -.08), ST = V(0, .82, -.22), HT = V(0, .84, .40), HB = V(0, .70, .44), RA = V(0, .36, -.52);
  [[BB, ST], [ST, HT], [BB, HB], [BB, RA], [ST, RA]].forEach(([a, b], i) => seg(lean, a, b, i < 3 ? .026 : .016, paint)); seg(lean, HT, HB, .03, paint); seg(fork, V(0, .1, -.02), V(0, -.12, .02), .022, steel); [-.05, .05].forEach((x) => seg(fork, V(x, -.1, .02), V(x, -.46, .14), .015, paint)); seg(fork, V(-.27, .2, -.06), V(.27, .2, -.06), .016, dark); seg(fork, V(0, .06, -.02), V(0, .2, -.04), .018, dark);
  seg(lean, ST, V(0, .93, -.25), .018, steel); const sad = add(lean, new T.CapsuleGeometry(.07, .16, 6, 12), dark); sad.rotation.x = Math.PI / 2; sad.scale.set(1.1, 1, .5); sad.position.set(0, .95, -.25);
  add(lean, new T.BoxGeometry(.24, .02, .42), dark).position.set(0, .78, -.56); const can = add(lean, new T.CylinderGeometry(.15, .15, .34, 20), std({ color: 0x5fa8ee, transparent: true, opacity: .85, roughness: .1 })); can.position.set(0, .97, -.58); add(lean, new T.CylinderGeometry(.06, .06, .08, 14), paint).position.set(0, 1.18, -.58);
  const crank = new T.Group(); crank.position.copy(BB); lean.add(crank); add(crank, new T.TorusGeometry(.09, .012, 8, 28), steel).rotation.y = Math.PI / 2; seg(crank, V(.08, 0, 0), V(.08, .16, 0), .012, steel); seg(crank, V(-.08, 0, 0), V(-.08, -.16, 0), .012, steel);
  const hip = V(0, 1.03, -.22), sh = V(0, 1.47, .02); seg(lean, V(0, 1.05, -.2), V(0, 1.42, -.0), .135, shirt); seg(lean, V(-.09, 1.02, -.2), V(.09, 1.02, -.2), .1, jean); add(lean, new T.SphereGeometry(.115, 24, 18), skin).position.set(0, 1.70, .10); const hel = add(lean, new T.SphereGeometry(.14, 24, 14, 0, Math.PI * 2, 0, Math.PI * .55), red); hel.position.set(0, 1.725, .09); hel.scale.set(.95, 1, 1.2); seg(lean, V(0, 1.5, .03), V(0, 1.62, .08), .045, skin);
  const pack = add(lean, new T.BoxGeometry(.26, .34, .14), M(BLUE, .7)); pack.position.set(0, 1.28, -.24); pack.rotation.x = .45;
  [-1, 1].forEach((s) => { seg(lean, V(s * .17, 1.40, .0), V(s * .24, 1.2, .16), .042, shirt); seg(lean, V(s * .24, 1.2, .16), V(s * .24, 1.04, .36), .034, skin); });
  const legs = [-1, 1].map((s) => { const u = add(lean, new T.CapsuleGeometry(.065, .4, 6, 10), jean), l = add(lean, new T.CapsuleGeometry(.05, .4, 6, 10), jean), f = add(lean, new T.BoxGeometry(.08, .06, .22), M(0xffffff)); return { s, u, l, f }; });
  const up = V(0, 1, 0), put = (o, a, b) => { const v = b.clone().sub(a); o.position.copy(a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(up, v.normalize()); };
  const pose = (ph) => { crank.rotation.x = ph; legs.forEach(({ s, u, l, f }) => { const a = ph + (s > 0 ? 0 : Math.PI); const ft = V(s * .13, BB.y + Math.cos(a) * .16 + .05, BB.z + Math.sin(a) * .16 + .02), h = V(s * .09, hip.y, hip.z), d = h.distanceTo(ft), L = .44; const mid = h.clone().add(ft).multiplyScalar(.5), k = Math.sqrt(Math.max(0, L * L - d * d / 4)); const dir = ft.clone().sub(h).normalize(); const fw = V(0, -dir.z, dir.y); if (fw.z < 0) fw.negate(); const kn = mid.addScaledVector(fw, k); put(u, h, kn); put(l, kn, ft); f.position.set(ft.x, ft.y - .04, ft.z + .04); }); };
  pose(.6); return { root, lean, fork, rear, front, pose };
}

window.PaaniRide = function (canvas, o = {}) {
  let ren; try { ren = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!o.keep }); } catch (e) { return null; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;
  const scene = new T.Scene(); scene.background = new T.Color(0xbcd8fb); scene.fog = new T.Fog(0xcfe2fb, 70, 290); const cam = new T.PerspectiveCamera(56, 1, .1, 600);
  scene.add(new T.HemisphereLight(0xeaf2ff, 0xc9b89c, 1.55)); const sun = new T.DirectionalLight(0xffe9c7, 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const s = sun.shadow.camera; s.left = s.bottom = -55; s.right = s.top = 55; s.far = 220; sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(sun, sun.target);
  const solids = buildTown(scene); buildPoints(scene); const bike = buildBike(); scene.add(bike.root);
  const st = { x: roadX(1) + 20, z: roadZ(3) + 2.4, a: Math.PI / 2, v: 0, steer: 0, ph: .6, lean: 0 }; const key = {}; let target = 0, run = false, last = 0, raf = 0, near = -1; const seen = new Set();
  const routeM = new T.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: .55 }); const segs = [0, 1, 2].map(() => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), routeM); m.rotation.x = -Math.PI / 2; m.position.y = .045; scene.add(m); return m; });
  let path = [];
  function route() { const p = POINTS[target]; const i = Math.max(0, Math.min(NX - 1, Math.round((st.x - X0) / PX))), j = Math.max(0, Math.min(NZ - 1, Math.round((st.z - Z0) / PZ))); const onV = Math.abs(st.x - roadX(i)) < RW / 2 + SW, onH = Math.abs(st.z - roadZ(j)) < RW / 2 + SW; const tz = p.rz - 1.6;
    if (onH && j === p.j) path = [[st.x, tz], [p.x, tz]]; else if (onV) path = [[roadX(i), st.z], [roadX(i), tz], [p.x, tz]]; else { let c = Math.round((p.x - X0) / PX + (st.x < p.x ? -.5 : .5)); c = Math.max(0, Math.min(NX - 1, c)); path = [[st.x, roadZ(j)], [roadX(c), roadZ(j)], [roadX(c), tz], [p.x, tz]]; }
    segs.forEach((m, k) => { const a = path[k], b = path[k + 1]; m.visible = !!b; if (!b) return; const h = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]); m.position.x = (a[0] + b[0]) / 2; m.position.z = (a[1] + b[1]) / 2; m.scale.set(h ? Math.abs(a[0] - b[0]) + .9 : .9, h ? .9 : Math.abs(a[1] - b[1]) + .9, 1); }); }
  function mini() { const c = o.mini; if (!c) return; const g = c.getContext('2d'), W = c.width, H = c.height, k = W / 150; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#c3d1ee'; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(k, k); g.rotate(st.a + Math.PI); g.translate(-st.x, -st.z); g.fillStyle = '#ffffff'; const LX = (NX - 1) * PX + RW, LZ = (NZ - 1) * PZ + RW; g.fillRect(-LX / 2, -LZ / 2, LX, LZ); g.fillStyle = '#d5dff4'; for (let i = 0; i < NX - 1; i++) for (let j = 1; j < NZ; j++) g.fillRect(roadX(i) + RW / 2, roadZ(j - 1) + RW / 2, PX - RW, PZ - RW); g.fillStyle = '#1a48dc'; g.fillRect(-500, roadZ(NZ - 1) + 27, 1000, 400); g.strokeStyle = '#2459f2'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); path.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); POINTS.forEach((p) => { g.fillStyle = { ok: '#2459f2', repair: '#d79a00', broken: '#d91c33' }[p.s]; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.rz - 3, 5, 0, 7); g.fill(); g.stroke(); }); g.setTransform(1, 0, 0, 1, W / 2, H / 2); g.scale(k, k); g.fillStyle = '#0a2590'; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke(); }
  function camera(dt, snap) { const f = Math.sin(st.a), h = Math.cos(st.a); const d = 4.6 + st.v * .09; const want = new T.Vector3(st.x - f * d - h * .0, 2.35 + st.v * .03, st.z - h * d); const k = snap ? 1 : 1 - Math.exp(-dt * 5); cam.position.lerp(want, k); const look = new T.Vector3(st.x + f * 3.2, 1.35, st.z + h * 3.2); cam.userData.l = cam.userData.l ? cam.userData.l.lerp(look, snap ? 1 : 1 - Math.exp(-dt * 9)) : look; cam.lookAt(cam.userData.l); cam.fov = 56 + st.v * .9; cam.updateProjectionMatrix(); }
  function place() { bike.root.position.set(st.x, Math.abs(((st.x - X0 + PX * 50) % PX + PX / 2) % PX - PX / 2) < RW / 2 || Math.abs(((st.z - Z0 + PZ * 50) % PZ + PZ / 2) % PZ - PZ / 2) < RW / 2 ? .02 : .18, st.z); bike.root.rotation.y = st.a; bike.lean.rotation.z = st.lean; bike.fork.rotation.y = st.steer * .5; sun.position.set(st.x - 45, 70, st.z + 38); sun.target.position.set(st.x, 0, st.z); }
  const hit = (x, z) => solids.some(([a, b, c, d]) => x > a - .55 && x < b + .55 && z > c - .55 && z < d + .55);
  function tick(dt, t) { const go = key.up ? 1 : 0, br = key.down ? 1 : 0, tr = (key.left ? 1 : 0) - (key.right ? 1 : 0); st.v += (go * 7 - br * 13 - st.v * .52) * dt; st.v = Math.max(br ? -2.2 : 0, Math.min(13, st.v)); st.steer += (tr - st.steer) * Math.min(1, dt * 7); const turn = st.steer * Math.min(1, Math.abs(st.v) / 2.4) * (2.05 - Math.min(1, st.v / 13) * .75) * Math.sign(st.v || 1); st.a += turn * dt; st.lean += (-st.steer * Math.min(1, st.v / 8) * .30 - st.lean) * Math.min(1, dt * 6);
    const nx = st.x + Math.sin(st.a) * st.v * dt, nz = st.z + Math.cos(st.a) * st.v * dt; if (!hit(nx, st.z)) st.x = nx; else st.v *= .9; if (!hit(st.x, nz)) st.z = nz; else st.v *= .9; const bx = (NX - 1) * PX / 2 + RW / 2 - .8, bz0 = Z0 - RW / 2 - 2, bz1 = roadZ(NZ - 1) + 25; st.x = Math.max(-bx, Math.min(bx, st.x)); st.z = Math.max(bz0, Math.min(bz1, st.z));
    const w = st.v * dt / .36; bike.rear.rotation.x += w; bike.front.rotation.x += w; if (go || st.v > 1.5) st.ph += st.v * dt * (go ? 1.15 : 0); bike.pose(st.ph); if (!calm.matches) POINTS.forEach((p, i) => { p.marker.position.y = 5.6 + Math.sin(t / 600 + i) * .22; p.marker.rotation.y = t / 1400; }); route(); place(); camera(dt);
    let n = -1; POINTS.forEach((p, i) => { if (Math.hypot(p.x - st.x, p.rz - 1.5 - st.z) < 8) n = i; }); if (n !== near) { near = n; if (n >= 0) seen.add(n); o.onNear && o.onNear(n, seen.size); } }
  let hud = 0; const report = () => { const p = POINTS[target]; let d = 0; for (let k = 1; k < path.length; k++) d += Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); o.onHud && o.onHud({ kmh: Math.round(Math.abs(st.v) * 2.2), dist: Math.round(d / 5) * 5, target, name: p.name }); };
  function loop(t) { if (!run) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; tick(dt, t); ren.render(scene, cam); if (t - hud > 120) { hud = t; report(); mini(); } raf = requestAnimationFrame(loop); }
  function size() { const w = canvas.clientWidth || 1440, h = canvas.clientHeight || 900; ren.setPixelRatio(Math.min(1.75, devicePixelRatio || 1)); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!run) still(); }
  function still() { route(); place(); camera(0, true); const f = Math.sin(st.a), h = Math.cos(st.a); cam.position.set(st.x - f * 3.9 + h * 1.9, 1.75, st.z - h * 3.9 - f * 1.9); cam.lookAt(st.x + f * 2.6, 1.55, st.z + h * 2.6 - .6); cam.fov = 58; cam.updateProjectionMatrix(); cam.userData.l = null; ren.render(scene, cam); report(); mini(); }
  size(); const ro = new ResizeObserver(size); ro.observe(canvas); const vis = () => { if (document.hidden) Object.keys(key).forEach((k) => (key[k] = false)); }; document.addEventListener('visibilitychange', vis);
  function view(i) { const p = POINTS[i]; Object.assign(st, { x: p.x + 3.4, z: p.rz - 3.1, a: Math.PI / 2 + .5, v: 0, steer: .5 }); target = i; route(); segs.forEach((m) => (m.visible = false)); place(); POINTS.forEach((q) => (q.marker.position.y = 5.6)); cam.position.set(p.x - 7.2, 2.6, p.rz + 5.2); cam.lookAt(p.x + .6, 2.75, p.z); cam.fov = 58; cam.updateProjectionMatrix(); cam.userData.l = null; ren.render(scene, cam); }
  return { view, start() { if (run) return; run = true; last = performance.now(); raf = requestAnimationFrame(loop); }, stop() { run = false; cancelAnimationFrame(raf); }, press(k, v) { key[k] = v; }, go(i) { target = i; route(); if (!run) still(); report(); }, jump(i) { const p = POINTS[i]; Object.assign(st, { x: p.x - 13, z: p.rz + 1.6, a: Math.PI / 2, v: 0, steer: 0 }); target = i; route(); place(); camera(0, true); if (!run) still(); }, step(n = 60, dt = 1 / 60) { for (let k = 0; k < n; k++) tick(dt, k * 16); ren.render(scene, cam); report(); mini(); }, state: st, destroy() { run = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', vis); ren.dispose(); } };
};
