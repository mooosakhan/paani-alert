# Paani Alert

CodeStorm Karachi Hack Day 2026 ka solo project, Task 1 (Water and rain). Hackathon subah 8 baje khatam hota hai.
Kharab nal par QR plate lagi hai. Banda scan karta hai, photo bhejta hai, aur 3 din ka repair target shuru ho jata hai.

## Kaise baat karni hai
- Jawab **Roman Urdu** mein do. Hindi (Devanagari) nahi. App ki likhai zyada tar **English** mein.
- Supabase, Vercel, GitHub ya kisi aur account par kuch banane, badalne ya mitane se pehle pooch lo.
- Har marhale ke baad ruk kar batao: kya bana, kaise check kiya, kya baqi hai.

## Pehle kya parhna hai
1. `ARCHITECTURE.md`: pages, API, database, Gemini, banane ki tarteeb
2. `DESIGN.md`: rang, font, images, map, QR maker, landing, ride
3. `screens/*.html`: har screen ka markup. Sizes, spacing aur likhai yahan se lo. `{{ }}` wali jagah state se aati hai. Yeh canvas ke liye bani hain, browser mein seedhi nahi khulengi

Database `schema.sql` aur sample data `seed.sql` mein hai. Yeh local Postgres par test hue hain, asli Supabase par nahi.

## Jo faislay ho chuke hain
- **Report web par hoti hai.** QR scan → `/p/[code]` browser mein → photo → `/t/[token]`. Is raste mein login, download ya onboarding kabhi nahi.
- **Aam log ka account nahi.** Woh database ko seedha nahi chhoote, sirf Next.js API ke zariye.
- **App (Expo)** technician ke liye hai, aur us ke liye jo baar baar report kare. Splash aur onboarding sirf app mein.
- **Manager** laptop par web dashboard chalata hai.
- **Asal farq 3 din ka repair target hai**, bina login ka QR nahi. Woh doosron ke paas bhi hai.
- **Aik hi neela `#2459F2`.** Main button kabhi navy nahi. Laal sirf kharab ya late cheez aur logo ke dot ke liye.
- Mobile screens ka layout pasand kiya ja chuka hai. Usay mat badlo.
- Emoji nahi. Demo ke data par "Sample data" likha rahe.

## Jo design mein nahi, code mein banana hai
Pehle char demo se pehle zaroori hain. Baqi screens jaisa hi style rakho.
1. **My reports:** is phone se bheji reports ki list. Login nahi, tracking tokens `localStorage` mein rakho.
2. **"Mera bhi yahi masla hai":** point par khuli report ho to `/p/[code]` par sab se upar dikhao. `POST /api/reports/[id]/me-too` chalao, phir usi report ki tracking par le jao.
3. **Tracking link mehfooz karna:** report ke baad "Save link on WhatsApp" button (`https://wa.me/?text=` + encode kiya hua link). Khud notification nahi jati, is liye onboarding 3 ki line "We send you a photo of the repair." ko "See a photo of the repair on your report." kar do.
4. **`/login`:** staff ka web login. Landing ka "Staff sign in" yahan aaye, seedha dashboard par nahi.
5. Laptop par report ka layout.
6. Manager ki technician approve karne wali screen. Tab tak `staff` ki row SQL editor se daalo.

## Tarteeb
Report flow aur tracking → login aur dashboard → map aur charts → Gemini → `/tech` → QR maker → landing → ride.
Expo app sirf tab jab web poora chal raha ho. Ride sab se aakhir mein.

## Pakke usool
- `SUPABASE_SERVICE_ROLE_KEY` aur `GEMINI_API_KEY` sirf server par. `.env.local` git mein nahi. Repo public hai.
- Gemini fail ho ya der kare to bhi report haath se bheji ja sake.
- UI ka kaam 390px width par screenshot le kar check karo.
- QR mein live link ho, `localhost` nahi.
