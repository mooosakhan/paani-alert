# Paani Alert: design guide (Claude Code ke liye)

Mobile app ki layout wahi rakhni hai jo canvas par hai. Sirf rang, logo, images aur map badalne hain.
Poora naqsha `ARCHITECTURE.md` mein hai. Yeh file sirf design ke liye hai.

## Theme: Sindh ki kashi tiles + ajrak
**Aik hi bright blue `#2459F2`** har jagah: splash, buttons, map ka paani, deewar, charts. Neela aur safed kashi tiles se. Laal ajrak se. **Laal sirf kharab ya late cheez ke liye.**

```css
:root{
  --primary:#2459F2; --primary-mid:#1642D8; --deep:#0A2590; --ink:#0D1430; --muted:#525C7B;
  --mist:#F2F5FC; --line:#DDE3F1; --white:#FFFFFF;
  --broken:#D91C33; --broken-bg:#FEF1F2;
  --repair:#B87900; --repair-text:#7D5200; --repair-bg:#FFF2D3;
  --fixed:#0B7468;  --fixed-bg:#DDF3EF;
  --r-button:14px; --r-card:22px; --r-sheet:28px;
}
```
- Font: **Instrument Sans** (400, 500, 600). Urdu: Noto Nastaliq Urdu, line-height 1.95.
- Bari headings: weight 600, letter-spacing -0.04em, line-height 1.
- **Gradient** (sidebar, landing ka map section, sign in header): `linear-gradient(180deg, #0A2590, #1642D8 48%, #2459F2)`. `--deep` sirf gradient ke upar wale siray, footer aur QR code mein, kisi button par nahi.
- `#0D1430` sirf likhai ka rang hai, background ka nahi.
- Purane rang mil jayen to badlo: `#1B3FC4`→`#2459F2`, `#0B1B4D`→`#0A2590`, `#C3152A`→`#D91C33`.
- Emoji nahi. Upar wale gradients ke ilawa koi aur gradient nahi.

## Images
| File | Kahan |
|---|---|
| `hero.jpg` | Landing page ka pehla hissa. Baen taraf khali deewar par heading |
| `wall.jpg` | Khali tile deewar: aakhri section, QR plate ka preview |
| `kashi-strip.jpg` | Tiles ki patti, sections ke upar 90 se 116px |
| `station.jpg`, `tap-leaking.jpg`, `tap-fixed.jpg` | Mobile app aur dashboard |
| `scan.jpg` | Scan screen ka background |
| `clay-tap.webp`, `clay-scan.webp`, `clay-matka.webp` | Onboarding 1, 2, 3 ke 3D objects (transparent) |
| `clay-clock.webp` | "Manager is checking" screen |
| `qr-plate.jpg` | "Add a water point" section |
| `city-3d.webp` | Landing ka 3D map, transparent, blue gradient par |
| `map-3d.jpg`, `map-top.jpg` | Manager map: 3D aur "From above" |
| `map-mobile.jpg` | Mobile app ka map |
| `ride-point.jpg`, `ride-start.jpg` | Ride section ki tasveer |

## Map
**Demo ke liye (tez):** image ke upar pins. `images/pins.json` mein har image ke liye `[x, y, topY]` hai, 0 se 1 tak.
`left = x*100%`, `top = y*100%`, aur pin par `transform: translate(-50%, -100%)`.

**Asli map ke liye:** MapLibre GL, `pitch: 50`, `bearing: -15`, aur buildings ki `fill-extrusion` layer.
Rang: zameen `#C9D6F2`, buildings `#F1F4FB`, sarkein `#FFFFFF`, pani `#1F3F98`, park `#6FB0A8`.
`seed.sql` mein andazan coordinates hain. Asli jagah Saylani se lena.

Manager map par yeh cheezein rakhni hain: filter (All, Needs help, In repair, Running), pin dabane par card, zoom, 3D / From above.

## QR plate maker (`/dashboard/qr`)
Fields: point name, area, code (khud agla number), website address, zuban (English, Urdu, Both), size (Sticker, A5, A4), rang.
Dahni taraf live preview, neeche Download SVG aur PNG. "Save" dabane par `water_points` mein nayi row.
```html
<script src="/ride/qr.min.js"></script>
<script>
  const { n, d } = PaaniQR(`${APP_URL}/p/PA-011`);
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`); path.setAttribute('d', d);
</script>
```

## Landing page ke sections
1. **Hero:** `hero.jpg`. "One photo. Water back in 3 days." Buttons: Report a tap, Take a ride
2. **Ek bara jumla:** "A water point can stay broken for days when nobody knows who to tell. Now the tap itself tells you."
3. **From the wall to the repair:** chaar phone screens: Scan, Send one photo, Watch the clock, See it running
4. **Every tap in the city, on one map:** blue gradient background, `city-3d.webp`, pin dabane par card
5. **Get on a bicycle and go see it:** `ride-point.jpg`, "Start riding" button
6. **Why 3 days?:** Kenya mein ausat intezar 27 din se 3 din hua. Source: Data4SDGs, Smart Handpump case study
7. **For the people who fix it:** dashboard ka screenshot
8. **Add a water point in a minute:** `qr-plate.jpg`, QR maker ka link
9. **Good to know:** chaar sawal jawab
10. **See a broken tap? Scan it.** aur footer

Images mein QR sirf namoona hai (example.com). Asli QR maker se banega.

3D mein zyada harkat mat dena. Hero par halka parallax kaafi hai (mouse ke sath 8 se 12px), aur `prefers-reduced-motion` mein band.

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
- **Gradient (onboarding):** `linear-gradient(180deg, #0A2590 0%, #1642D8 24%, #2459F2 40%, #B9D0FE 53%, #EDF3FF 62%, #FFFFFF 72%)`
- **Gradient (splash):** `linear-gradient(180deg, #0A2590 0%, #1642D8 34%, #2459F2 60%, #9DBCFC 84%, #EAF1FF 100%)`
- **Supabase, email code:** Confirm signup wale email template mein `{{ .Token }}` lagao, warna code ki jagah link jayega. "10 minutes" ko apni OTP expiry setting ke barabar rakho.
- **Supabase, approval:** `staff` table mein jis ki row nahi, usay Pending dikhao. Manager ki "approve" screen abhi nahi bani, demo ke liye row SQL editor se daalo.
- **Buttons:** pehla `#2459F2`, doosra `#E6EAF4`, height 56, radius 16.

## `screens/`
Naye design ka markup, sirf dekhne ke liye. `{{ }}` wali jagah state se aati hai. Is se sizes, spacing aur likhai copy karo.
Yehi screens canvas par bhi hain, wahan chala kar dekh lo.

## Claude Code ka pehla prompt
```
CLAUDE.md, ARCHITECTURE.md aur DESIGN.md poori parho. screens/ ko reference samjho.
Abhi code mat likho. Pehle mujhe batao: kya samjhe, kaunsi accounts aur keys chahiye, aur pehle marhale ka plan.
Meri haan ke baad sirf marhala 1 aur 2 banao: Next.js setup, phir /p/[code] se /t/[token] tak ka flow. 390px par screenshot le kar check karo, phir ruk jao.
```

**Tarteeb:** report flow → dashboard → QR maker → landing → ride. Ride sab se aakhir mein, kyunke judge ke number asli flow par hain.
