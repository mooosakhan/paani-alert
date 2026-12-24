# Paani Alert: design guide (Claude Code ke liye)

**Poora UI canvas jaisa hai** (25 Dec 2026 ka faisla): font, shakal, layout, tasveerein, sab. Sirf aik farq: canvas ka halka neela `#62C5FE` hamari jagah `#2459F2` hai.
Canvas: https://claude.ai/artifact/Hm3ZYL9yZUEf5uKTiAszyY. Poora naqsha `ARCHITECTURE.md` mein hai. Yeh file sirf design ke liye hai.

## Theme
Asli tokens `web/app/globals.css` (web) aur `mobile/components/ui.tsx` (app) mein hain. Naya rang pehle wahan dekho.

| Kaam | Rang |
|---|---|
| Brand: main button, hero, charts | `#2459F2` (`--brand`, har organization ka apna) |
| Page | `#EEF0F2` |
| Card | Safed, gol kone 26 se 32px, border nahi |
| Field | `#F3F4F6` |
| Chuni hui cheez, active tab, kaala button | `#14181C` (tanker portal ke menu mein neela) |
| Likhai / halki likhai | `#101418` / `#66707A` |
| Kharab ya late | `#D91C33` |
| Kaam jari | `#7D5200` on `#FFF2D3` |
| Theek | `#0B7468` on `#DDF3EF` |

- Font: **DM Sans** (400, 500). Urdu: Noto Nastaliq Urdu, line-height 1.95.
- Bari headings: weight 500, letter-spacing -0.04em, line-height 1.06.
- Buttons, chips, tabs: poore gol (pill). Neele par likhai safed.
- Neeche tairta hua safed menu, gol QR button dahni taraf. App mein wahi menu native hai.
- Waqt **ticks** se dikhta hai (chhoti khari lakeerein), aur masla gilaas se: bhara, aadha, khali.
- Icons aik hi jagah: `packages/shared/src/icons.ts`, web aur app dono wahin se lete hain.
- Emoji nahi. Gradient sirf landing ke hero mein (neela neeche halka hota hai). Baqi jagah sada neela, us par clay cheezein aur safed badal.

## Images
| File | Kahan |
|---|---|
| `wall.jpg` | Khali tile deewar: aakhri section, QR plate ka preview |
| `kashi-strip.jpg` | Tiles ki patti, sections ke upar 90 se 116px |
| `station.jpg`, `tap-leaking.jpg`, `tap-fixed.jpg` | Mobile app aur dashboard |
| `scan.jpg` | Scan screen ka background |
| `clay-tap.webp`, `clay-scan.webp`, `clay-matka.webp` | Onboarding 1, 2, 3 ke 3D objects (transparent) |
| `clay-clock.webp` | "Manager is checking" screen |
| `qr-plate.jpg` | "Add a water point" section |
| `cloud*.webp`, `drops*.webp`, `rings.webp` | Neele khane ki sajawat |
| `city-3d.webp` | Landing ka 3D map, transparent, neele par |
| `map-3d.jpg`, `map-top.jpg` | Manager map: 3D aur "From above" |
| `map-mobile.jpg` | Mobile app ka map |
| `ride-point.jpg`, `ride-start.jpg` | Ride section ki tasveer |

## Map
**Demo ke liye (tez):** image ke upar pins. `images/pins.json` mein har image ke liye `[x, y, topY]` hai, 0 se 1 tak.
`left = x*100%`, `top = y*100%`, aur pin par `transform: translate(-50%, -100%)`.

**Asli map ke liye:** MapLibre GL, `pitch: 50`, `bearing: -15`, aur buildings ki `fill-extrusion` layer.
Rang: zameen `#C9D6F2`, buildings `#F1F4FB`, sarkein `#FFFFFF`, pani `#1F3F98`, park `#6FB0A8`.
`seed.sql` mein andazan coordinates hain. Asli jagah Saylani se lena.

**Groups:** qareeb ke pins mil kar aik neela gol bante hain jis mein ginti hoti hai (`supercluster`). Zoom in ya gol dabane par khulte hain. Kone ka laal nishan: andar kitne points ko madad chahiye. Chuna hua pin group mein nahi chhupta.

Manager map par yeh cheezein rakhni hain: filter (All, Needs help, In repair, Running), pin dabane par card, zoom, 3D / From above.

## QR plate maker (`/dashboard/qr`)
Fields: point name, area, code (khud agla number), website address, zuban (English, Urdu, Both), size (Sticker, A5, A4). Rang hamesha `#2459F2`.
Dahni taraf live preview, neeche Download SVG aur PNG. "Save" dabane par `water_points` mein nayi row.
```html
<script src="/ride/qr.min.js"></script>
<script>
  const { n, d } = PaaniQR(`${APP_URL}/p/PA-011`);
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`); path.setAttribute('d', d);
</script>
```

## Landing page ke sections
1. **Hero:** neela khana, badal, chaar card ka pankha. "One photo. Water back in 3 days." Buttons: Report a tap, Take a ride
2. **Ek bara jumla:** "A water point can stay broken for days when nobody knows who to tell. Now the tap itself tells you."
3. **From the wall to the repair:** chaar phone screens: Scan, Send one photo, Watch the clock, See it running
4. **Every tap in the city, on one map:** neela background, `city-3d.webp`, pin dabane par card
5. **Get on a bicycle and go see it:** `ride-point.jpg`, "Start riding" button
6. **Why 3 days?:** Kenya mein ausat intezar 27 din se 3 din hua. Source: Data4SDGs, Smart Handpump case study
7. **For the people who fix it:** dashboard ka screenshot
8. **Add a water point in a minute:** `qr-plate.jpg`, QR maker ka link
9. **Good to know:** chaar sawal jawab
10. **See a broken tap? Scan it.** aur footer

Images mein QR sirf namoona hai (example.com). Asli QR maker se banega.

3D mein zyada harkat mat dena. Hero ke cards khulte waqt aik dafa phailte hain, hisse scroll par aik dafa upar aate hain, FAQ aaram se khulta hai. Is se zyada nahi, aur `prefers-reduced-motion` mein sab band.

## Loader aur harkat (web aur app dono)
| Kab | Kya dikhe | Web | App |
|---|---|---|---|
| Button dabaya | Usi button mein spinner, rang wahi | `aria-busy` | `<Button busy>` |
| List ya safha aa raha hai | Aane wali cheez ki shakal (skeleton) | `Loader.tsx`, `staff/bones.tsx` | `components/Loader.tsx` |
| Map, ride ya poora khali safha | Neela qatra jo bharta hai | `DropLoader` | `DropLoader` |
| Kuch nahi aaya | Wajah aur "Try again" | `Loading` (`staff/kit.tsx`) | `Retry` |

- Khali safha ya akela "Loading..." kabhi nahi. Loader 0.18 second baad aata hai, taake tez jawab par jhapke nahi.
- Harkat sirf jab kuch badla ho: intezar ke baad cheez ka aana, photo ka aana, onboarding ka agla qadam. Dobara khule safhe aur har 10 second ki taza maloomat par nahi.
- App ki saari harkat `mobile/components/motion.tsx` mein hai. Phone par "Reduce motion" on ho to sirf spinner ghoomta hai.

## Ride (3D cycle)
`ride/ride-demo.html` browser mein kholo, chalta hua namoona hai. Next.js mein:
1. `ride.source.js` ko `web/lib/ride.js` mein rakho, `npm i three qrcode-generator`.
2. Page par `dynamic(() => import('./Ride'), { ssr: false })`. Sirf `/ride` par load karo, landing par nahi (file 600 KB hai).
3. Istemal:
```js
import '@/lib/ride';
const g = window.PaaniRide(canvas, {
  mini: miniCanvas,                          // chhota map, 2D canvas
  onHud: ({ kmh, dist, name }) => {},        // speed aur faasla
  onNear: (i) => {},                         // point ke paas pohanche to index, door gaye to -1
});                                          // WebGL na ho to null
g.start(); g.press('up', true); g.go(2); g.destroy();   // up, down, left, right
```
Points `ride.source.js` ke upar `POINTS` mein hain. `s`: `ok`, `repair` ya `broken`. Supabase ka asli status yahan de do.

## Pehli dafa app kholna aur sign in

- **Rasta:** Splash, Language, Welcome 1 se 3, Allow, phir Map. "I already have an account" Sign in par jata hai.
- **Aam log:** account ki zaroorat nahi. Sign in sirf technician aur staff ke liye hai.
- **Technician:** SignUp, Code (email par 6 digit), Pending (manager confirm kare), phir Jobs.
- **Splash:** app load hote hi khud agay barh jaye. Language sirf pehli dafa poocho.
- **Zubanein:** English, Urdu, Sindhi (`mobile/lib/words.ts`). **Sindhi abhi kisi Sindhi janne wale ne check nahi ki.**
- **Onboarding:** neela khana upar (clay cheez aur badal), neeche safed par heading aur gol buttons.

## `screens/`
**Purana design**, ab sirf likhai dekhne ke liye. Shakal canvas se lo. `{{ }}` wali jagah state se aati hai. Is se sizes, spacing aur likhai copy karo.

## Claude Code ka pehla prompt
```
CLAUDE.md, ARCHITECTURE.md aur DESIGN.md poori parho. screens/ ko reference samjho.
Abhi code mat likho. Pehle mujhe batao: kya samjhe, kaunsi accounts aur keys chahiye, aur pehle marhale ka plan.
Meri haan ke baad sirf marhala 1 aur 2 banao: Next.js setup, phir /p/[code] se /t/[token] tak ka flow. 390px par screenshot le kar check karo, phir ruk jao.
```

**Tarteeb:** report flow → dashboard → QR maker → landing → ride. Ride sab se aakhir mein, kyunke judge ke number asli flow par hain.
