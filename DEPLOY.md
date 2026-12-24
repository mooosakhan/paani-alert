# Deploy

Web Vercel par, API AWS par, database MongoDB Atlas par. Teeno **Mumbai** mein rakho (`ap-south-1`, Vercel `bom1`), taake har scan tez ho.
Secrets kabhi git, chat ya screenshot mein nahi.

## 1. MongoDB Atlas
1. Cluster Mumbai mein. Database user banao jis ke paas sirf `readWrite` ho.
2. **Network Access** mein AWS server ka IP dalo. Sample data dalte waqt apna IP bhi.
3. URI mein database ka naam zaroor ho: `mongodb+srv://USER:PASSWORD@.../paani_alert`

Sample data (yeh sab par "Sample data" likha aata hai):
1. `api/.env.live` file banao (git mein nahi jati). Is mein `MONGODB_URI=...` aur `SEED_PASSWORD=...` (kam az kam 12 huroof, apna naya).
2. `npm run seed:live`, phir Saylani ke asli plants: `npm run import-plants:live`

`--reset` live database par jaan boojh kar nahi chalta.

## 2. API, AWS par
Repo ke root mein `Dockerfile` hai. App Runner, ECS, Lightsail container ya EC2, sab par chalegi. **Lambda nahi:** purani photos ki safai aur aage ki yaad-dihani ke liye server ko chalte rehna hai.

| Setting | Value |
|---|---|
| Port | `4000` |
| Health check | `/health` |
| Memory | 512 MB kaafi |
| `NODE_ENV` | `production` (image mein pehle se) |
| `MONGODB_URI` | Atlas wali URI |
| `JWT_SECRET`, `PHOTO_SECRET`, `PROXY_SECRET` | Teeno alag, har aik `openssl rand -hex 32` se |
| `WEB_URL` | Web ka address, maslan `https://<project>.vercel.app`. Email ke links isi se bante hain |
| `GEMINI_API_KEY` | Marzi. Na ho to banda masla khud chunta hai |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Marzi (Nodemailer). Port 465 ya 587; `EMAIL_FROM` maslan `Paani Alert <SMTP_USER wala address>`. Na ho to invite link copy kar ke bhejna hoga, aur khud signup aur "Forgot password" band rahenge |

- Koi secret na ho to API start hi nahi hogi. Yeh jaan boojh kar hai.
- **HTTPS lazmi:** web se API tak login aur `PROXY_SECRET` jate hain. App Runner aur Lightsail container khud HTTPS dete hain. EC2 par domain aur Caddy ya load balancer lagana hoga.
- Check: `https://API-ADDRESS/health` par `{"ok":true}` aaye.

Super admin (`/platform`) ka account sirf haath se banta hai: `npm run create-owner:live -w api -- email@example.com "Pura Naam"`. Password wahin poocha jata hai.

## 3. Web, Vercel par
1. Naya project, repo `paani-alert`, **Root Directory `web`**.
2. Environment variables: `API_URL` (AWS ka https address, aakhir mein `/` nahi) aur `PROXY_SECRET` (**bilkul wahi jo API par hai**).
3. Domains mein `saylani.musakhan.tech` jorho. DNS pehle se Vercel par hai.

## 4. Live check
- `https://saylani.musakhan.tech/p/PA-001`: neela, Saylani
- `https://<project>.vercel.app/o/tankers/p/KHI-014`: jamni, Sample Tankers
- `https://saylani.musakhan.tech/o/tankers/p/KHI-014`: page na mile
- Asli phone se photo wali report, WiFi aur mobile data dono par

QR plates sirf is check ke baad chhapein.

## 5. Mobile app
1. `mobile/.env.local` mein `EXPO_PUBLIC_WEB_URL=https://<project>.vercel.app`. Yeh address app ke andar chhapta hai, is mein koi secret nahi.
2. Apne phone par dekhna: `npm run dev:mobile`, phone aur computer aik hi WiFi par, phir Expo Go se QR scan. `npm run dev:web` aur `npm run dev:api` bhi chal rahe hon.
3. Android APK: `mobile/` mein `npx eas-cli init`, phir `npx eas-cli build -p android --profile preview`. Expo account chahiye.
4. Naye kaam ki khabar (push) ke liye `eas init` aur Android par Firebase (FCM) key lazmi hai. Us ke baghair app chalti hai, bas khabar nahi aati.
5. iPhone par dene ke liye paid Apple Developer account. Tab tak iPhone wale technician web par `/tech` chalayen.
