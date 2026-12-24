# Paani Alert: Architecture

Manzoor shuda plan, 25 December 2026. Pehla (Supabase wala) plan git ke pehle commit mein hai.
Har marhale ki haalat section 10 mein.

Web, mobile app, backend, tamam portals aur white label.

## Context

- Pehla plan (`ARCHITECTURE.md`) sirf Saylani aur Supabase ke liye tha. Ab product **kai organizations** chalayega, aur stack aap ne tay kiya hai: **Next.js, Node.js, MongoDB, Expo**.
- **Badalna sasta hai:** `web/.env.local` abhi khali namoona hai, yani Supabase kabhi juda hi nahi. Report aur tracking ka UI bacha rahega, sirf data ka hissa badlega.
- **Nateeja:** aik code, aik database, aik mobile app. Nayi organization banane ke liye code nahi likhna, sirf form bharna hai.
- **Address:** sab kuch aik hi Vercel domain par, har organization `/o/<slug>` ke neeche. Subdomain nahi.

---

## 1. Bari tasveer

```mermaid
flowchart TD
  R[Aam banda: phone browser] --> W[Next.js on Vercel]
  M[Manager / Org owner: laptop] --> W
  S[Super admin: aap] --> W
  T[Technician: Expo app ya web /tech] --> A
  W -->|/api/* rewrite| A[Node.js API: Express on AWS]
  A --> D[(MongoDB Atlas)]
  A --> C[Cloudinary: private photos]
  A --> G[Gemini: photo se masla]
  A --> P[Expo Push + Email API]
```

**Portals aapas mein seedha baat nahi karte.** Sab aik hi API aur database istemal karte hain. Manager ne kaam diya to database badla, aur technician ko wahi record dikhta hai.

| Hissa | Chuna gaya | Wajah |
|---|---|---|
| Web | Next.js 16 + Tailwind (jo `web/` mein hai) | Pehle se bana hua |
| API | Node.js 22, Express 5, TypeScript, Zod, Mongoose | Web aur app dono aik hi API chalayen |
| Database | MongoDB Atlas | Aap ka faisla |
| Photos | Cloudinary, private + signed URL | MongoDB ki 0.5 GB jagah photos se bhar jayegi |
| Mobile | Expo (stable SDK), Expo Router | Aap ka faisla |
| AI | Gemini, sirf API server se | Key kabhi browser ya app mein nahi |
| Taza data | Har 5 se 10 second polling + push notification | WebSocket ke baghair kam cheezein tooti hain |
| Shared code | `packages/shared` | Types, Zod schemas, waqt ka hisab aik jagah |

### Folders (npm workspaces)
```
web/              Next.js: public pages + tamam web portals
api/              Express
  src/modules/    auth, orgs, assets, reports, requests, team, insights, photos, platform
  src/lib/        db, tenant, storage, gemini, push, email, jobs
mobile/           Expo
packages/shared/  Zod schemas, types, feature list, time.ts
```

---

## 2. Log aur un ke portals

| Role | Kahan | Kya kar sakta hai | Kya nahi |
|---|---|---|---|
| **Super admin** (`platform_owner`) | `<platform>.vercel.app/platform` | Organization banana/rokna, features ki ijazat, owner ko invite, ginti dekhna | Photo, note, phone number nahi dekh sakta |
| **Org owner** | `/dashboard` + `/dashboard/settings` | Manager ka sab kaam + naam, masle, target, features, managers | Jo feature platform ne nahi diya, on nahi kar sakta |
| **Manager** | `/dashboard` | Reports, assign, plates, requests, team, insights | Organization ki settings |
| **Technician** (truck company mein dispatcher/workshop) | Expo app ya `/tech` | Sirf apne kaam: directions, madad mangna, mukammal karna | Doosron ke kaam |
| **Aam banda** | `/p/[code]`, `/t/[token]` | Report, tracking, "mera bhi", dobara kholna, plant mangna | Login ki zaroorat hi nahi |

Aik banda do organizations mein ho sakta hai, is liye **role user par nahi, `membership` par hai**.

### Web routes
| Route | Screen (canvas) |
|---|---|
| `/` | Landing |
| `/o/[org]` | Organization ka pehla safha. Neeche ke public safhe isi ke andar hain, maslan `/o/saylani/p/PA-001` |
| `/p/[code]` | Point → Camera → Review; OpenReport; DirtyWater; TruckReport |
| `/t/[token]` | Tracking, Fixed, StillBroken, TruckTrack |
| `/my-reports` | MyReports (tokens `localStorage` mein) |
| `/ask`, `/r/[token]` | PlantAsk, PlantStatus |
| `/map`, `/ride` | Public map, 3D ride |
| `/login`, `/invite/[token]` | StaffLogin; invite qabool karna |
| `/dashboard` | Dashboard ya TruckBoard |
| `/dashboard/reports/[id]` | Report, ReportHelp |
| `/dashboard/{insights,plates,requests,team,settings}` | Insights, Plates, Requests, Team, OrgSetup (owner wala) |
| `/tech`, `/tech/jobs/[id]` | Jobs, Job, CantFix |
| `/platform`, `/platform/orgs/[id]` | Orgs, OrgSetup |

**Design mein nahi, usi style mein banani hain:** invite qabool karna, owner ki settings (OrgSetup ka chhota roop), assets ki list, organization rokne ki tasdeeq, laptop par report.

---

## 3. White label

### Address se organization kaise pehchani jati hai
1. Har link mein organization ka slug hota hai: `<project>.vercel.app/o/saylani/p/PA-001`, `<project>.vercel.app/o/tankers/p/KHI-014`.
2. Page slug se organization dhoondta hai. Anjaan slug par "page na mile".
3. `web/proxy.ts` sirf `/api/v1/*` ko API server tak bhejta hai, is liye browser aur app dono aik hi domain se baat karte hain.

- Nayi organization ke liye Vercel ya DNS mein kuch nahi karna.
- **Address ka slug sirf public page chunta hai, ijazat nahi deta.** Staff ki organization hamesha login token se aati hai.
- **QR plate chhapne se pehle Vercel ka address pakka karein.** Project ka naam ya slug badla to lagi hui plates band ho jayengi.

### Organization ki settings
- **Cheez (kind):** `water_point`, `truck`, ya dono.
- **Brand:** naam aur logo. Rang sab ka aik hi neela `#2459F2`: web par `--color-primary`, app mein `BLUE`. Laal, peela, teal sirf status ke liye.
- **Masle:** har aik ka naam, target ghante, on/off, `isUnsafe`, `routing`, `closeWith`.

| Masla ki setting | Matlab | Misal |
|---|---|---|
| `targetHours` | Kitne waqt mein | Leak 72, Did not arrive 4 |
| `isUnsafe` | Har scan par "Do not drink" | Dirty water |
| `routing` | `auto` ya `manager_only` | "Asked for extra money" driver tak na jaye |
| `closeWith` | `photo` ya `answer` | Nal par photo, truck par jawab |

### Features
Teen shartein, teeno sahi hon to feature chalta hai:
**platform ne ijazat di** AND **owner ne on kiya** AND **us kism ki cheez par lagta hai**.

| Key | Water | Truck | Off ho to |
|---|---|---|---|
| `core` | Hamesha | Hamesha | Band nahi hota |
| `qr` | Haan | Haan | List se chuno |
| `photoAi` | Haan | Haan | Banda khud masla chune |
| `unsafeWarning` | Haan | Haan | Warning nahi |
| `requests` | Naya plant | Tanker | Button aur menu ghaib |
| `techSignup` | Haan | Haan | Sirf invite se |
| `publicMap`, `ride` | Haan | Nahi | Link ghaib |

API par `requireFeature('requests')`, UI mein `<Feature name="requests">`. Off karne se purana data nahi mit-ta.

### Nayi organization banane ka rasta
1. Super admin `/platform` par **Add an organization** dabata hai: naam, kism, address, features.
2. System us kism ke tayyar masle dal deta hai. Status `setup`.
3. Owner ko invite: email, aur copy hone wala link (7 din, aik dafa).
4. Owner password banata hai, masle aur areas theek karta hai, manager aur technician bulata hai.
5. Assets jorta hai (aik aik ya CSV), plates chhapta hai. Status `active`.

`suspended`: staff login band, naye report band, magar purane tracking links chalte rahein.

---

## 4. Database (MongoDB)

Har collection mein `orgId`, siwaye `users`, `sessions`, `jobs` ke. Waqt hamesha UTC, dikhana `Asia/Karachi` mein.

**`organizations`** (aik document mein poori config, taake aik hi query lage)
```
name, slug, status: setup|active|suspended
kinds[], brand{logoPhotoId}
allowedFeatures[], features[]
areas[{key, name}]
problems[{key, kind, label, title, labelUr, targetHours, isUnsafe, routing, closeWith, isOn}]
offer{name, short, choices[]} | null   // log kya maang sakte hain; null: "water plant". Abhi settings screen mein nahi
```

**`users`**: email, passwordHash, fullName, emailVerifiedAt, isPlatformOwner
**`memberships`**: orgId, userId, role, areaKeys[], status `pending|active|declined|disabled`, isAvailable
**`sessions`**: userId, membershipId, refreshHash, expiresAt, deviceName
**`invites`**: orgId, email, role, areaKeys[], tokenHash, expiresAt, usedAt
**`emailCodes`**: email, purpose, codeHash, attempts, expiresAt

**`assets`** (nal, plant ya truck)
```
orgId, kind, code, name, areaKey, location{Point} | null
routeLabel, driverLabel        // sirf truck
isSample, isActive
```

**`reports`**
```
orgId, assetId, kind, areaKey
problemKey, problemTitle, targetHours     // us waqt ki copy; settings badalne se purani report na badle
note, whereWaiting, aiSummaryUr, severity
photoId, resolvePhotoId, answerText
status: new|assigned|resolved,  isOpen
assigneeId, assignedAt, resolvedAt, dueAt
help{reason, note, at, partSentAt} | null
affectedCount, worksCount, reopenCount
trackingToken, isSample, createdAt
```

**`reportFollowers`**: reportId, deviceId (aik phone aik dafa ginti)
**`reportEvents`**: reportId, type, actorId, data, at (timeline aur hisab)
**`photos`**: orgId, storageKey, purpose, state `temp|attached`, createdAt
**`requestGroups`**: orgId, kind, areaKey, status `received|visit|approved|running|declined`, count, declineReason, assetId
**`requests`**: groupId, trackingToken, landmark, need, location, people, currentSource, phone
**`pushDevices`**: userId, expoToken, platform
**`jobs`**: type, payload, runAt, lockedUntil, attempts
**`auditLogs`**: orgId, actorId, action, before, after (settings, role, features)

### Zaroori indexes
| Index | Kaam |
|---|---|
| `reports {orgId, assetId, problemKey}` unique, sirf `isOpen: true` | Aik cheez par aik masle ki aik hi khuli report |
| `assets {orgId, code}` unique | Do organizations dono `PA-001` rakh sakti hain |
| `reports {trackingToken}`, `requests {trackingToken}` unique | Tracking |
| `reports {orgId, isOpen, dueAt}` | Dashboard, sab se zaroori pehle |
| `reports {assigneeId, isOpen, dueAt}` | Technician ka kaam |
| `memberships {orgId, userId}`, `reportFollowers {reportId, deviceId}` unique | Double entry ki rok |
| `organizations {slug}` unique | Address |
| `sessions`, `invites`, `emailCodes` par TTL | Khud safai |
| `assets {location: 2dsphere}` | Qareeb ke points |

### Organizations ka data alag rakhna
MongoDB mein Supabase wali RLS nahi. Is liye teen tehain:
1. **Mongoose plugin:** jis query mein `orgId` na ho woh error de. Sirf `platform` module khaas ijazat se nikal sakta hai.
2. `orgId` **hamesha token se**, body ya header se kabhi nahi.
3. **Test:** organization A ke login se B ke har staff endpoint par `404` aaye. Yeh test fail ho to deploy nahi.

---

## 5. Report ki zindagi

```mermaid
stateDiagram-v2
  [*] --> new
  [*] --> assigned: technician khud mil gaya
  new --> assigned: manager ne diya
  assigned --> assigned: kisi aur ko diya
  assigned --> new: technician available nahi
  assigned --> resolved: photo ya jawab ke sath
  new --> resolved: manager ne jawab diya
  resolved --> new: abhi bhi kharab hai
```

"Late" status nahi, hisab hai: `isOpen && dueAt < now`. Pin: **teal/hara** koi khuli report nahi, **peela** kaam jari, **laal** kisi ke paas nahi ya late.

**Report aana**
1. Browser photo chhoti karta hai (`web/lib/compress.ts`) aur `POST /photos` karta hai. Photo sirf aik dafa jati hai.
2. `POST /photos/:id/analyze`: Gemini, 8 second had. Masle ki list usi organization ki. Fail ho to banda khud chunta hai.
3. `POST /reports`. Usi masle ki khuli report ho to ginti barhti hai, warna nayi banti hai. Do log aik sath bhejein to unique index rokta hai aur API dobara koshish kar ke ginti barhati hai.
4. **Auto assign:** `routing: auto` ho to us area ka, available, sab se kam khule kaam wala technician. Koi na mile to `new`, aur manager ko khabar.
5. `/t/[token]`, `localStorage` mein save, aur "Save link on WhatsApp".

**Technician**
1. Push: "Leaking tap, Korangi Point 1. 72 hours left."
2. Job: pehle wali photo, directions, waqt.
3. **Can't fix now**, teen wajah:

| Wajah | Kya hota hai |
|---|---|
| I need a part | Kaam usi ke paas, manager ko khabar, "The part is on its way" |
| I am not available | Status `new`, manager doosre ko deta hai |
| It needs a bigger repair | Kaam usi ke paas, manager ke paas sab se upar |

   Teeno mein **waqt chalta rehta hai**.
4. **Mark as fixed**: photo lazmi. Truck mein likha hua jawab.

**Baad mein:** "Yes, it works" ginti barhata hai. "Still broken" usi report ko **pehli deadline** ke sath dobara kholta hai. Us dauran usi masle ki nayi report khul chuki ho to us mein jor deta hai.

**Requests:** Received → Site visit → Approved → Running, ya wajah ke sath Declined. Aik area ki requests aik group mein. Running par "Add the point and make its plate" asset bana deta hai.

---

## 6. API

Base `/api/v1`. Error hamesha `{ error: { code, message } }`. Har input Zod se. Report aur resolve par `Idempotency-Key`, taake kamzor internet par do dafa na bane.

| Group | Endpoints |
|---|---|
| **Public** | `GET /public/orgs/:slug` · `GET /public/orgs/:slug/assets` · `GET /public/orgs/:slug/assets/:code` |
| | `POST /public/orgs/:slug/photos` · `POST /public/photos/:id/analyze` · `POST /public/orgs/:slug/reports` · `POST /public/orgs/:slug/reports/:id/me-too` |
| | `GET /public/track/:token` · `POST /public/track/:token/{works,still-broken}` · `POST /public/orgs/:slug/requests` · `GET /public/requests/:token` |
| **Auth** | `POST /auth/{login,refresh,logout,signup,verify-email,forgot,reset}` · `POST /auth/invites/:token/accept` · `GET /auth/me` |
| **Technician** | `GET /tech/jobs` · `GET /tech/jobs/:id` · `POST /tech/jobs/:id/{help,resolve}` · `PATCH /tech/availability` · `POST /tech/push-devices` |
| **Manager** | `GET /manage/reports` · `GET /manage/reports/:id` · `POST /manage/reports/:id/{assign,part-sent,resolve}` · CRUD `/manage/assets` + `/import` · `/manage/team`, `/:id/{approve,decline,disable}` · `/manage/invites` · `/manage/requests/:id/status` · `GET /manage/insights` |
| **Org owner** | `GET/PATCH /org/settings` · `PATCH /org/features` · `PUT /org/problems` · `PUT /org/areas` |
| **Super admin** | `GET/POST /platform/orgs` · `GET/PATCH /platform/orgs/:id` · `POST /platform/orgs/:id/{owner-invite,suspend,activate}` · `GET /platform/stats` |

Public tracking ka jawab kabhi technician ka naam, phone ya note nahi deta. "The driver does not see who reported" is liye sach hai ke hum reporter ki pehchan jama hi nahi karte.

---

## 7. Login aur security

- **Token:** access JWT 15 min, refresh 30 din, har istemal par badalta hai aur database mein sirf hash.
- **Web:** `httpOnly`, `Secure`, `SameSite=Lax` cookie. `/api/*` Vercel se API tak rewrite hota hai, is liye cookie usi domain ki rehti hai. Badalne wali har request par `Origin` check.
- **App:** token `expo-secure-store` mein, `Authorization` header.
- **Har staff request par** membership check: disable kiya hua technician foran bahar.
- Password `argon2id`. Super admin ka account sirf `npm run create-owner` se, signup se kabhi nahi.
- **Technician signup:** email code (10 min, 5 koshish) → `pending` → manager approve → kaam milna shuru.
- **Spam:** phone (`deviceId`) aur point par sakht had, IP par narm. Pakistan mein aik IP hazaron mobile users ka hota hai.
- `proxy.ts` aik secret header lagata hai, taake API asli IP par tabhi bharosa kare jab request hamare web se aaye.
- Photo: JPEG ke asli bytes check, 4 MB had, EXIF location hat chuki. Signed URL 1 ghanta.
- Request wala phone number sirf manager dekhe, aur band hone ke 90 din baad mit jaye.

---

## 8. Mobile app (Expo)

**Aik hi app, sab organizations ke liye.** Login ke baad naam membership se. Report ke liye app kabhi lazmi nahi: QR hamesha browser kholta hai.

| Marhala | Screens |
|---|---|
| **M1: technician** | Splash, SignIn, Forgot, SignUp, Code, Pending, Jobs, Job, CantFix |
| **M2: baar baar report karne wala** | Language, Welcome 1-3, Allow, Main, Scan, Point, Camera, Review, Tracking, Fixed, MyReports, PlantAsk |

- `expo-router`, `expo-camera`, `expo-location`, `expo-secure-store`, `expo-notifications`.
- **Internet na ho to:** repair ki photo phone mein save, "Waiting to send", internet aate hi khud jaye. wahi photo dobara jaye to server pehli dafa wala jawab deta hai.
- **Aam banda aur staff alag:** aam bande ke tabs Map, Ask, My reports aur scan hain. Staff login ke tabs Jobs, Map, Profile: report karne wali screens band, map par sirf raasta aur "Open your job". Profile dono ke liye hai. Aam bande ka account nahi, is liye us ke paas sign out ki jagah "Remove my reports" hai.
- **Push:** Android par Expo Go mein push nahi chalta, development build chahiye. Firebase (FCM) key bhi.
- **Dena:** Android ke liye EAS se APK link. iPhone ke liye paid Apple Developer account; tab tak iPhone wale `/tech` chalayen.

| Kab | Kise | Kaise |
|---|---|---|
| Kaam mila / part raste mein | Technician | Push |
| 24 ghante baqi, ya late | Technician + manager | Push, dashboard |
| Kisi ko nahi mila, madad chahiye, dobara khula | Manager | Dashboard, email |
| Signup manzoor | Technician | Push, email |
| Theek ho gaya | Aam banda | Tracking link. Khud message nahi jata |

**Background kaam:** `jobs` collection, API har 30 second dekhti hai: push, email, deadline ki yaad, 24 ghante purani lawaris photos ki safai. Redis ki zaroorat nahi.

---

## 9. Kahan chalega

| Cheez | Jagah | Dhyan |
|---|---|---|
| Web | Vercel | Muft plan ghair-tijarati kaam ke liye hai; bechna shuru ho to paid |
| API | AWS (aap ka faisla, 25 December) | `Dockerfile` repo ke root mein. Static IP wala chhota server aur Caddy (`deploy/`), Lambda nahi. Tareeqa `DEPLOY.md` mein |
| Database | Atlas Free | 0.5 GB, 100 operations/second, 500 connections, backup nahi. Asli data se pehle paid |
| Photos | Cloudinary | Private delivery muft plan par **pehle test karein**. Na chale to `storage.ts` ke peeche MongoDB GridFS |
| Email | Nodemailer, SMTP (port 465) | Kuch servers par SMTP band hota hai: deploy ke baad aik asli signup se check karein |
| AI | Gemini Flash | Had AI Studio mein dekhein. Muft tier ka data Google istemal kar sakta hai: asli logon ke liye paid key |

**Secrets, sirf API par:** `MONGODB_URI`, `JWT_SECRET`, `PROXY_SECRET`, `CLOUDINARY_*`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `SMTP_PASS`, `EXPO_ACCESS_TOKEN`.
**Web par:** `API_URL`, `PROXY_SECRET`. Kisi par `NEXT_PUBLIC_` nahi.

Har account (Atlas, AWS, Cloudinary, Vercel, Firebase, DNS) banane ya badalne se **pehle aap se poocha jayega**.

---

## 10. Banane ki tarteeb

Har marhale ke baad ruk kar: kya bana, kaise check kiya, kya baqi hai.

**Haalat (25 December 2026):** marhala 0 se 10 ka code mukammal. **Baqi: deploy** (`DEPLOY.md`), asli Gemini key ke sath aik photo, aur app asli phone par.
- Email Nodemailer (SMTP) se jati hai, magar SMTP ki settings na hon to bhi kaam chalta hai: invite ka link copy ho jata hai.
- `GET /public/resolve` ki zaroorat nahi rahi: `/public/orgs/:slug` kaafi hai. `GET /public/orgs` app aur `/find` ke liye chalti hui organizations ki list deta hai.
- `/find?to=map|ride|ask`: landing ke buttons yahan aate hain. Aik hi organization ho to seedha us ke safhe par.
- Photos abhi GridFS mein hain (`api/src/lib/storage.ts`).
- `jobs` collection nahi bani: push aur email foran jate hain, aur "24 ghante baqi" ya late ki yaad-dihani API har 5 minute dekhti hai.
- **App:** login, jobs, repair, camera scan aur My reports app ke apne hain. "Ask" tab aur pani mangne ka form bhi app ke apne hain. Map, report bhejna aur tracking app ke andar website ke wahi safhe hain, taake dono jagah hamesha aik jaise rahen. Zabanein English aur Urdu; Sindhi ka tarjuma kisi jaanne wale se chahiye.
- Computer par: `localhost:3000/o/saylani/p/PA-001` aur `localhost:3000/o/tankers/p/KHI-014`. App: `npm run dev:mobile`.

| # | Kaam | Mukammal kab |
|---|---|---|
| **0** | Git, workspaces, `packages/shared`, docs naye faislon par | `web` pehle ki tarah chalti hai |
| **1** | API ki bunyaad: MongoDB, models, tenant plugin, auth, seed (Saylani, Sample Tankers) | Cross-organization test pass |
| **2** | **Report flow** naye API par: photo, report, me-too, tracking, still broken, my reports | Phone se scan se tracking tak, dono organizations par |
| **3** | `proxy.ts`, deploy | Aik code, aik domain, do organizations |
| **4** | Login, manager dashboard, assign, team, invite | Naya technician approve hote hi kaam paye |
| **5** | `/tech`: Jobs, Job, CantFix | Photo ke baghair band na ho |
| **6** | Super admin + owner settings, features, masle | **Form se nayi organization, baghair code ke, report le sake** |
| **7** | Gemini | Key hata do, report phir bhi jaye |
| **8** | Map, insights, plates, requests, TruckBoard | Canvas se milta ho |
| **9** | Expo M1, push, offline | Airplane mode mein fix, phir khud chala jaye |
| **10** | Landing, Expo M2, 3D ride | Ride sab se aakhir |

**Agar submit ka waqt aa jaye:** marhala 5 tak poora demo hai, 6 white label ka saboot. Is se pehle 9 aur 10 shuru na karein. Jo na bana ho use "design" kahein, "ban gaya" nahi.

### Mojooda files ka kya hoga
| File | Kya |
|---|---|
| `web/components/{ReportFlow,Tracker,ShareButton,ui}.tsx` | Rahenge; data naye API se |
| `web/lib/compress.ts` | Waisa hi |
| `web/lib/{time,faults,limits}.ts` | `packages/shared` mein. `faults.ts` water ke default masle ban jata hai |
| `web/lib/{supabase-server,points,track}.ts`, `web/app/api/**` | Logic `api/src/modules` mein, phir yahan se hatein |
| `supabase/schema.sql` | Qaide API mein, phir folder hat jaye |
| `data/saylani-plants.csv` | Saylani ki apni file ke 303 RO plants. `accuracy`: `exact` (Plus Code ya Google pin), `landmark`, `area` (sirf ilaqa), `missing` (jagah chahiye, map par nahi). Database mein: `npm run import-plants` |
| `data/saylani-ro-plants.csv` | Pehli Google Maps research, 30 plants. Ab sirf hawale ke liye |
| `ARCHITECTURE.md`, `CLAUDE.md`, `WHITE-LABEL.md` | Is plan ke mutabiq update |

Nakli reports **sirf sample points** par (`isSample: true`: PA-001 se PA-010, TW-001). Saylani ke asli plant par nakli kharabi nahi dikhani.

---

## 11. Check kaise hoga

- **API tests** (Vitest + Supertest, local `mongod`): do log aik sath report karein to aik hi report; har status ka qaida; feature off ho to `403`; organization A se B ka data `404`.
- **Poora chakkar:** 390px par scan → photo → report → assign → fix → before/after → still broken. Yeh dono organizations par.
- **Canvas se muqabla:** har screen ka screenshot, mobile 390px, dashboard 1440px.
- **Kharabi ke test:** Gemini band, photo upload fail, internet beech mein gaya, aik button do dafa dabaya.
- **Asli phone:** iPhone aur Android camera se QR, WiFi aur mobile data dono par.

## 12. Jo abhi shamil nahi
Tanker booking aur payment, billing, har organization ki alag app, form builder, SMS/WhatsApp khud bhejna, WebSocket, super admin ka kisi organization ke andar jana.
