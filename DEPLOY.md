# Deploy

Web Vercel par, API AWS par, database MongoDB Atlas par. Teeno **Mumbai** mein rakho (`ap-south-1`, Vercel `bom1`), taake har scan tez ho.
Secrets kabhi git, chat ya screenshot mein nahi.

## 1. MongoDB Atlas
1. Cluster Mumbai mein. Database user banao jis ke paas sirf `readWrite` ho.
2. **Network Access** mein AWS server ka IP dalo. Sample data dalte waqt apna IP bhi.
3. URI mein database ka naam zaroor ho: `mongodb+srv://USER:PASSWORD@.../paani_alert`

**Data pehle se hai (25 December 2026):** `paani_alert` mein Saylani, Sample Tankers aur Tayaba dal chuke hain, dobara seed ki zaroorat nahi.

Naye khali database ke liye: `api/.env.live` mein `MONGODB_URI=...` aur `SEED_PASSWORD=...` (kam az kam 12 huroof), phir `npm run seed:live`, `npm run import-plants:live` aur `npm run import-plants:live -- tayaba`. `--reset` live database par jaan boojh kar nahi chalta.

## 2. API, AWS par
**Aik chhota server (Lightsail instance ya EC2) aur us par static IP.** Wajah: Atlas ke Network Access mein pakka IP dalna hai, aur container services ka bahar jane wala IP badalta rehta hai. App Runner naye customers ke liye 30 April 2026 se band hai. Lambda bhi nahi: yaad-dihani aur purani photos ki safai ke liye server chalta rehna chahiye.

1. Lightsail, Mumbai: Ubuntu 24.04, 1 GB RAM. Static IP lagao. Firewall mein 22, 80, 443. Qeemat banate waqt screen par dekh lo.
2. Atlas, Network Access: yahi static IP.
3. DNS (Vercel, musakhan.tech): `api` naam ka A record, static IP par. Yeh address logon ko kabhi nazar nahi aata: sirf Vercel ka server is se baat karta hai, aur HTTPS ke liye naam chahiye.
4. Apne computer se code bhejo (GitHub key ki zaroorat nahi):
   `git archive HEAD | ssh ubuntu@IP 'mkdir -p paani && tar -x -C paani'`
5. Server par: `sudo apt update && sudo apt install -y docker.io docker-compose-v2`
6. Server par `paani/deploy` mein: `cp api.env.example api.env && chmod 600 api.env`, phir `nano api.env` se values bharo.
7. Wahin: `sudo API_DOMAIN=api.musakhan.tech docker compose up -d --build`
8. Check: `https://api.musakhan.tech/health` par `{"ok":true}`. Na aaye to `sudo docker compose logs api`.

Naya code: qadam 4 aur 7 dobara. `api.env` apni jagah rehti hai.

| Setting | Value |
|---|---|
| `MONGODB_URI` | Atlas wali URI |
| `JWT_SECRET`, `PHOTO_SECRET`, `PROXY_SECRET` | Teeno alag, har aik `openssl rand -hex 32` se |
| `WEB_URL` | Web ka address, maslan `https://<project>.vercel.app`. Email ke links isi se bante hain |
| `GEMINI_API_KEY` | Marzi. Na ho to banda masla khud chunta hai |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Marzi (Nodemailer). Port 465 ya 587; `EMAIL_FROM` maslan `Paani Alert <SMTP_USER wala address>`. Na ho to invite link copy kar ke bhejna hoga, aur khud signup aur "Forgot password" band rahenge |

- Koi secret na ho to API start hi nahi hogi. Yeh jaan boojh kar hai.
- **HTTPS lazmi:** web se API tak login aur `PROXY_SECRET` jate hain. Caddy certificate khud leta hai, bas DNS pehle lag chuka ho.

Super admin (`/platform`) ka account sirf haath se banta hai: `npm run create-owner -w api -- email@example.com "Pura Naam"` (`api/.env.local` Atlas par ho). Password wahin poocha jata hai. **Abhi Atlas mein koi super admin nahi.**

## 3. Web, Vercel par
1. Naya project, repo `paani-alert`, **Root Directory `web`**.
2. Environment variables: `API_URL` (AWS ka https address, aakhir mein `/` nahi) aur `PROXY_SECRET` (**bilkul wahi jo API par hai**).
3. **Domain wahi jo Vercel khud de** (`https://<project>.vercel.app`). Sab organizations isi par hain, `/o/<slug>` ke neeche. Yahi address API ki `WEB_URL` aur app ki `EXPO_PUBLIC_WEB_URL` mein likho. `paani-alert.vercel.app` hamara nahi, us par kisi aur ki website hai.
4. Project ka naam pehle hi soch kar rakho: plates chhapne ke baad address nahi badal sakta.
5. Production branch `main` hai: pehle kaam wahan merge aur push ho.

## 4. Live check
- `https://<project>.vercel.app/o/saylani/p/PA-001`: Saylani
- `https://<project>.vercel.app/o/tankers/p/KHI-014`: Sample Tankers
- `https://<project>.vercel.app/o/saylani/p/KHI-014`: page na mile
- `https://<project>.vercel.app/find?to=ask`: "Tayaba" yahan sab ko dikhega. Un ki ijazat na ho to live se pehle organization ko rok do
- Asli phone se photo wali report, WiFi aur mobile data dono par

QR plates sirf is check ke baad banayen aur chhapein: `node web/scripts/plates.mjs https://<project>.vercel.app`

## 5. Mobile app
1. `mobile/.env.local` mein `EXPO_PUBLIC_WEB_URL=https://<project>.vercel.app`. Yeh address app ke andar chhapta hai, is mein koi secret nahi.
2. Apne phone par dekhna: `npm run dev:mobile`, phone aur computer aik hi WiFi par, phir Expo Go se QR scan. `npm run dev:web` aur `npm run dev:api` bhi chal rahe hon.
3. Android APK: `mobile/` mein `npx eas-cli init`, phir `npx eas-cli build -p android --profile preview`. Expo account chahiye.
4. Naye kaam ki khabar (push) ke liye `eas init` aur Android par Firebase (FCM) key lazmi hai. Us ke baghair app chalti hai, bas khabar nahi aati.
5. iPhone par dene ke liye paid Apple Developer account. Tab tak iPhone wale technician web par `/tech` chalayen.
