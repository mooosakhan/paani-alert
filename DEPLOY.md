# Deploy

Web Vercel par, API AWS par, database MongoDB Atlas par. Teeno **Mumbai** mein rakho (`ap-south-1`, Vercel `bom1`), taake har scan tez ho.
Secrets kabhi git, chat ya screenshot mein nahi.

## Poora project aik AWS server par (25 December 2026 se yahi chal raha hai)
Web, API aur Caddy (HTTPS) teeno EC2 `13.51.72.57` par, Docker mein. Region Stockholm (`eu-north-1`), t3.micro, 2 GB swap. Bahar se sirf Caddy khula hai.

1. AWS Security Group, inbound: 80 aur 443 sab ke liye (`0.0.0.0/0`), 22 sirf apne IP ke liye.
2. Atlas, Network Access: `13.51.72.57/32`.
3. Naya code bhejna (web isi computer par build hoti hai, commit hona zaroori nahi):
   `deploy/aws.sh ubuntu@13.51.72.57 ~/Downloads/paani.pem pani.moosakhan.tech`
4. Secrets server par `paani/deploy/api.env` aur `web.env` mein. `PROXY_SECRET` dono mein aik hi. Badalne ke baad wahin `sudo docker compose up -d --force-recreate`.
5. Logs: server par `paani/deploy` mein `sudo docker compose logs api` (ya `web`, `caddy`).

- **Plates chhapne se pehle** Elastic IP lagao: us ke baghair server stop/start hone par IP badal jata hai, aur DNS ka A record aur Atlas dono badalne parte hain. Domain badalna ho to: DNS ka A record, `api.env` mein `WEB_URL`, app ka `LIVE_URL`, phir qadam 3 naye domain ke sath.
- Neeche hissa 2 aur 3 purana tareeqa hai (web Vercel par, sirf API AWS par). Us ke liye `deploy/compose.yml` aur `deploy/Caddyfile` ka purana version git ke commit `6353821` mein hai.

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
1. APK khud live address par chalti hai (`LIVE_URL`, `mobile/lib/config.ts`). Expo Go mein bhi live chahiye to `mobile/.env.local` mein `EXPO_PUBLIC_WEB_URL=https://pani.moosakhan.tech`; khali ho to is computer wali web.
2. Apne phone par dekhna: `npm run dev:mobile`, phone aur computer aik hi WiFi par, phir Expo Go se QR scan. `npm run dev:web` aur `npm run dev:api` bhi chal rahe hon.
3. Android APK: `mobile/` mein `npx eas-cli init`, phir `npx eas-cli build -p android --profile preview`. Expo account chahiye.
4. Naye kaam ki khabar (push) ke liye `eas init` aur Android par Firebase (FCM) key lazmi hai. Us ke baghair app chalti hai, bas khabar nahi aati.
5. iPhone par dene ke liye paid Apple Developer account. Tab tak iPhone wale technician web par `/tech` chalayen.
