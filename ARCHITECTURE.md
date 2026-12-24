# Paani Alert: Architecture

**Ek line mein:** har water point par ek QR sticker. Scan karo, photo bhejo, aur 3 din ka repair countdown shuru.

**Track:** Paani Alert (Task 1) · **Pehla user:** Saylani water points · **Team:** 1 banda

## 1. System

```mermaid
flowchart TD
  P[Aam banda: phone browser] -->|QR se khula page| N[Next.js on Vercel]
  M[Manager: laptop] --> N
  N -->|photo, server se| G[Gemini API]
  N -->|service role| S[(Supabase: DB, Photos, Auth, Realtime)]
  T[Technician: Expo app] <-->|login + RLS| S
  S -->|live updates| M
```

| Hissa | Tool | Kaam |
|---|---|---|
| Web | Next.js (App Router), TypeScript, Tailwind | Report page, tracking, dashboard, API |
| Backend | Supabase | Postgres, photo storage, login, live updates |
| AI | Gemini API | Photo se kharabi, shiddat, Urdu khulasa |
| Map | Leaflet + OpenStreetMap | Rangeen pins |
| Charts | Recharts | Do chart |
| QR | `qrcode` npm package | Print hone wale stickers |
| Mobile | Expo (web ke baad) | Technician ka kaam |
| Hosting | Vercel | Public link |

**Do raste, do usool**
- **Aam log** ka koi login nahi, aur woh database ko kabhi seedha nahi chhoote. Sirf Next.js API ke zariye.
- **Staff** login karta hai, aur database khud (RLS) tay karta hai ke kaun kya dekhe.

## 2. Pages

| Route | Kis ke liye | Kya hai |
|---|---|---|
| `/` | Sab | Taaruf aur points ka map; QR na ho to yahan se point chuno |
| `/p/[code]` | Aam banda | Report page. QR yahi kholta hai |
| `/t/[token]` | Aam banda | Tracking: Report mili → Technician ko di → Theek ho gaya |
| `/login` | Staff | Email + password |
| `/dashboard` | Manager | Map, board, countdown, charts |
| `/dashboard/qr` | Manager | Tamam QR stickers, print ke liye |
| `/tech` | Technician | Web version, agar Expo app na ban paye |

### Report page ka flow
1. QR scan → point ka naam aur ilaqa pehle se bhara hua.
2. Us point par khuli report ho to upar dikhao, button **"Mera bhi yahi masla hai"**.
3. Warna photo lo → browser photo ko chhota kare (lambi side 1280px, JPEG).
4. Gemini kharabi suggest kare → banda tasdeeq kare ya badle → bhejo.
5. Tracking link mile.

## 3. API

| Endpoint | Input | Kaam |
|---|---|---|
| `POST /api/analyze` | photo | Gemini se JSON lao. Kuch save nahi hota |
| `POST /api/reports` | code, fault, severity, note, summary, photo | Photo `reports/<uuid>.jpg` mein, phir `submit_report()` |
| `POST /api/reports/[id]/me-too` | - | `add_me_too()` |
| `GET /api/track/[token]` | - | Sirf status, waqt aur dono photos ke signed URL |

Staff ke kaam seedha Supabase se: `rpc('assign_report')`, `rpc('fix_report')`.

**Server par lazmi check:** photo ka type image ho, size 4 MB se kam, fault list mein se ho, note 500 huroof tak.

## 4. Gemini

Model ka naam `GEMINI_MODEL` env mein rakho. AI Studio mein jo Flash model free tier par dikhe, woh lo.

Prompt:

```
You inspect photos of public drinking water points in Karachi (taps, RO plants, tanks).
Pick the single most likely visible fault.
Do not guess about water safety or anything not visible in the photo.
If the photo does not show a water point, set is_water_point to false.
summary_ur: one short, simple Urdu sentence in Urdu script.
```

Structured output schema:

```json
{
  "is_water_point": "boolean",
  "fault": "no_water | leak | dirty_water | broken_tap | filter | power | other",
  "severity": "low | medium | high",
  "confidence": "number 0-1",
  "summary_ur": "string"
}
```

**AI fail ho to bhi app chale:**
- 8 second mein jawab na aaye, ya error ho: form khali khule, banda khud kharabi chune.
- `confidence` 0.6 se kam: suggestion dikhao, magar pehle se select na karo.
- `is_water_point` false: "Dobara photo lein" kaho, magar bhejne se mat roko.

## 5. Database

Poora SQL `schema.sql` mein hai.

```mermaid
erDiagram
  WATER_POINTS ||--o{ REPORTS : has
  STAFF ||--o{ REPORTS : repairs
  WATER_POINTS { text code  text name  text area  float lat  float lng }
  STAFF { uuid id  text full_name  text role  text area }
  REPORTS { uuid tracking_token  text fault  text severity  text status  int affected_count  timestamptz due_at }
```

**Status:** `new` → `assigned` → `fixed`

**Qaide jo database khud lagata hai**
- Ek point par ek kharabi ki ek hi khuli report. Dobara aaye to `affected_count` barhta hai.
- Report usi ilaqe ke sab se kam masroof technician ko khud chali jati hai. Koi na ho to `new` rehti hai aur manager chunta hai.
- `due_at` = report ke waqt se 3 din.
- Photo ke baghair "Fixed" nahi ho sakta.
- Technician sirf apna kaam dekh aur band kar sakta hai.

**Pin ka rang (`point_status` view)**
- Hara: koi khuli report nahi
- Peela: technician laga hua hai, waqt baqi hai
- Laal: kisi ko assign nahi, ya 3 din guzar gaye

## 6. Live updates

- **Dashboard aur technician app:** Supabase Realtime, `reports` table par.
- **Tracking page:** har 5 second baad `/api/track/[token]`. Is se aam logon ko database ka rasta nahi dena parta.

## 7. Folders

```
paani-alert/
  web/
    app/
      page.tsx
      p/[code]/page.tsx
      t/[token]/page.tsx
      login/page.tsx
      dashboard/page.tsx
      dashboard/qr/page.tsx
      tech/page.tsx
      api/analyze/route.ts
      api/reports/route.ts
      api/reports/[id]/me-too/route.ts
      api/track/[token]/route.ts
    components/   ReportForm, FaultPicker, PointMap, Board, Countdown, Charts, Timeline
    lib/          supabase-server.ts, supabase-browser.ts, gemini.ts, faults.ts, compress.ts
  mobile/         Expo: login, jobs list, job detail
  supabase/       schema.sql, seed.sql
  README.md
```

`lib/faults.ts` mein har kharabi ka Urdu naam aur icon ek hi jagah rakho.

## 8. Environment variables

| Naam | Kahan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + server |
| `SUPABASE_SERVICE_ROLE_KEY` | **Sirf server** |
| `GEMINI_API_KEY` | **Sirf server** |
| `GEMINI_MODEL` | Sirf server |
| `NEXT_PUBLIC_APP_URL` | QR ke link ke liye |

`.env.local` ko GitHub par kabhi mat dalna. Repo public hai.

## 9. Banane ki tarteeb

Har marhale ke baad deploy karo aur asli phone par chalao.

| # | Kaam | Kab mukammal samjho |
|---|---|---|
| 1 | Supabase setup, `schema.sql`, users, `seed.sql`; khali Next.js app Vercel par | Live link khulta hai |
| 2 | Report page + `/api/reports`, abhi Gemini ke baghair | Phone se QR scan kar ke report database mein aaye |
| 3 | Tracking page aur "Mera bhi yahi masla hai" | Dosri report nayi row na banaye |
| 4 | Login, dashboard: board, countdown, assign | Report bina refresh ke board par aaye |
| 5 | Map aur do charts | Pins ka rang sahi badle |
| 6 | Gemini | Internet band karo, phir bhi haath se report jaye |
| 7 | `/tech` web page | Photo ke sath "Fixed" ho |
| 8 | Expo app, **sirf agar 1 baje tak 1 se 7 tayyar hon** | Phone par kaam live aaye |
| 9 | QR print, demo ki mashq, README, video, screenshots | Submit |

**Waqt:** 4:45 tak jo bana ho submit kar do. 6 baje naye features band. 8 baje tak testing aur behtari.

## 10. Demo se pehle check

- [ ] QR mein live Vercel link hai, `localhost` nahi
- [ ] iPhone aur Android dono par scan kiya
- [ ] Venue ka WiFi aur mobile data dono par chala
- [ ] Demo points par "Sample data" likha hai
- [ ] Backup video phone mein hai

## 11. Jo abhi nahi hai (judge pooche to saaf batao)

- Jhooti ya spam reports ki rok nahi. Agla qadam: rate limit.
- App band ho to technician ko notification nahi jati. Agla qadam: push notification.
- Kis ke paas smartphone nahi, us ke liye raasta nahi. Agla qadam: sticker par phone number.
- 3 din ek target hai. Asli waada Saylani ki repair team ke sath tay hoga.
