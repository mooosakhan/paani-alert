# Paani Alert

CodeStorm Karachi Hack Day 2026 ka solo project, Task 1 (Water and rain). Hackathon subah 8 baje khatam hota hai.
Kharab nal par QR plate lagi hai. Banda scan karta hai, photo bhejta hai, aur 3 din ka repair target shuru ho jata hai.

## Kaise baat karni hai
- Jawab **Roman Urdu** mein do. Hindi (Devanagari) nahi. App ki likhai zyada tar **English** mein.
- MongoDB Atlas, AWS, Vercel, Cloudinary, GitHub, DNS ya kisi aur account par kuch banane, badalne ya mitane se pehle pooch lo.
- Har marhale ke baad ruk kar batao: kya bana, kaise check kiya, kya baqi hai.

## Pehle kya parhna hai
1. `ARCHITECTURE.md`: portals, white label, API, database, banane ki tarteeb. Kisi bhi ikhtilaf mein yeh file aakhri hai
2. `DESIGN.md`: rang, font, images, map, QR maker, landing, ride
3. `screens/*.html`: purane design ka markup, sirf likhai ke liye. Shakal canvas aur `DESIGN.md` se lo. `{{ }}` wali jagah state se aati hai. Yeh canvas ke liye bani hain, browser mein seedhi nahi khulengi

Poora UI canvas jaisa hai (DM Sans, gol buttons, kaala active, clay tasveerein). Sirf canvas ka halka neela hamare yahan `#2459F2` hai: https://claude.ai/artifact/Hm3ZYL9yZUEf5uKTiAszyY

## Stack
Next.js (`web/`), Node.js + Express (`api/`), MongoDB, Expo (`mobile/`), shared code (`packages/shared`).
Supabase chhor diya gaya hai aur us ka code hat chuka hai. Purana code git ke pehle commit mein hai.
Chalana: `npm run seed`, phir `npm run dev:api` aur `npm run dev:web` (app: `npm run dev:mobile`). Address `localhost:3000/o/saylani/p/PA-001` aur `localhost:3000/o/tankers/p/KHI-014`. Deploy: `DEPLOY.md`. Tests: `npm test`, types: `npm run typecheck`. Sample data dobara: `npm run seed -- --reset`. Saylani ke asli plants: `npm run import-plants` (`data/saylani-plants.csv`). Tayaba: `npm run seed -- --tayaba`, phir `npm run import-plants -- tayaba` (`data/tayaba-facilities.csv`).
`npm install` hamesha root se, `web/` ke andar se nahi.

## Jo faislay ho chuke hain
- **Report web par hoti hai.** QR scan → `/p/[code]` browser mein → photo → `/t/[token]`. Is raste mein login, download ya onboarding kabhi nahi.
- **Aam log ka account nahi.** Woh database ko seedha nahi chhoote, sirf Node.js API ke zariye.
- **App (Expo)** technician ke liye hai, aur us ke liye jo baar baar report kare. Splash aur onboarding sirf app mein.
- **Manager** laptop par web dashboard chalata hai. **Super admin** `/platform` par organizations banata hai.
- **White label:** aik code, aik database, aik app. Har organization ki apni settings. **Sab kuch aik hi Vercel domain par**, har organization `/o/<slug>` par (user ka faisla, 25 December 2026). Kisi organization ka subdomain ya apna domain nahi.
- **Har staff query mein `orgId`**, aur woh hamesha login token se aata hai.
- **Asal farq repair target hai** (Saylani ke liye 3 din; har masle ki apni setting), bina login ka QR nahi. Woh doosron ke paas bhi hai.
- **Sab ka aik hi neela `#2459F2`**, Tayaba aur tankers samet. Organization ka apna rang nahi hota, na koi rang chunne ki setting. Main button kabhi navy nahi. Laal sirf kharab ya late cheez aur logo ke dot ke liye.
- Canvas ka layout pasand kiya ja chuka hai. Usay mat badlo.
- App mein English, Urdu aur Sindhi. Sindhi ka tarjuma abhi kisi janne wale ne check nahi kiya.
- Emoji nahi. Screen par "Sample data", "Test" ya "Demo" ka koi chip ya label nahi (user ka faisla, 25 December 2026). `isSample` data mein rehta hai, sirf dikhta nahi. Koi poochhe to sach batao ke reports sample hain.

## Jo design mein nahi, code mein banana hai (sab ban chuka hai)
Pehle char demo se pehle zaroori the. Baqi screens jaisa hi style rakho.
1. **My reports:** is phone se bheji reports ki list. Login nahi, tracking tokens `localStorage` mein rakho.
2. **"Mera bhi yahi masla hai":** point par khuli report ho to `/p/[code]` par sab se upar dikhao. `POST /public/orgs/:slug/reports/:id/me-too` chalao, phir usi report ki tracking par le jao.
3. **Tracking link mehfooz karna:** report ke baad "Save link on WhatsApp" button (`https://wa.me/?text=` + encode kiya hua link). Khud notification nahi jati, is liye onboarding 3 ki line "We send you a photo of the repair." ko "See a photo of the repair on your report." kar do.
4. **`/login`:** staff ka web login. Landing ka "Staff sign in" yahan aaye, seedha dashboard par nahi.
5. Laptop par report ka layout.
6. Manager ki technician approve karne wali screen. (Canvas: Team)
7. **Pani mangna:** har organization ki apni `offer` (Saylani: water plant, Tayaba: water facility). App mein "Ask" tab, website par `/find?to=ask` aur `/ask`.

## Tarteeb
`ARCHITECTURE.md` section 10, marhala 0 se 10. Expo app sirf jab web poora chal raha ho. Ride sab se aakhir mein.

## Pakke usool
- `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY` aur baqi secrets sirf API server par. `.env.local` aur `.env.live` git mein nahi. Repo private hai, phir bhi secrets git mein kabhi nahi.
- Gemini fail ho ya der kare to bhi report haath se bheji ja sake.
- UI ka kaam 390px width par screenshot le kar check karo.
- QR mein live link ho, `localhost` nahi.
- **Tayaba ki ijazat abhi nahi li.** Naam har jagah sirf "Tayaba" (user ka faisla, 25 December 2026), "demo" nahi. Ijazat milne tak asli logon ko us par darkhwast bhejne ko na kaha jaye.
- Nakli reports sirf sample points par (`isSample: true`: PA-001 se PA-010, TW-001), Saylani ke asli plants par kabhi nahi.
