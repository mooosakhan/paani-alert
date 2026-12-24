# Deploy

Web Vercel par, API AWS par, database MongoDB Atlas par. Teeno **Mumbai** mein rakho (`ap-south-1`, Vercel `bom1`), taake har scan tez ho.
Secrets kabhi git, chat ya screenshot mein nahi.

## 1. MongoDB Atlas
1. Cluster Mumbai mein. Database user banao jis ke paas sirf `readWrite` ho.
2. **Network Access** mein AWS server ka IP dalo. Sample data dalte waqt apna IP bhi.
3. URI mein database ka naam zaroor ho: `mongodb+srv://USER:PASSWORD@.../paani_alert`

Sample data (yeh sab par "Sample data" likha aata hai):
1. `api/.env.live` file banao (git mein nahi jati). Is mein `MONGODB_URI=...` aur `SEED_PASSWORD=...` (kam az kam 12 huroof, apna naya).
2. `npm run seed:live`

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

- Koi secret na ho to API start hi nahi hogi. Yeh jaan boojh kar hai.
- **HTTPS lazmi:** web se API tak login aur `PROXY_SECRET` jate hain. App Runner aur Lightsail container khud HTTPS dete hain. EC2 par domain aur Caddy ya load balancer lagana hoga.
- Check: `https://API-ADDRESS/health` par `{"ok":true}` aaye.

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
