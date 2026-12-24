# Paani Alert: aik product, kai organizations

Design: canvas ka "White label" page. Yeh file faislay likhti hai. Is ka code aur database abhi nahi bana.

## Usool
**Har organization ke liye alag code kabhi nahi.** Aik code, aik database, aur har organization ki apni settings.
Agar koi cheez sirf aik customer maange to pehle poocho: kya yeh setting ban sakti hai? Nahi to mat banao.

## Saylani ka product 3 hisson mein tootta hai

| Hissa | Matlab | Saylani | Truck company |
|---|---|---|---|
| Cheez (asset) | Jis par QR plate lagti hai | Nal, RO plant | Tanker truck |
| Masla | Kya kharab hai, aur kitne waqt mein jawab | Leak, 3 din | Nahi aaya, 4 ghante |
| Feature | Kya on hai | Sab | Map aur ride band |

Truck chalta hai, is liye us ka map pin nahi hota, aur report "kahan intezar tha" poochti hai. "3 din" product ka usool nahi, Saylani ki setting hai.

## Features

| Feature | Water point | Truck | Off ho to |
|---|---|---|---|
| Reports aur tracking | Hamesha on | Hamesha on | Band nahi hota |
| QR plates | Haan | Haan | Point list se chuna jata hai |
| Photo suggestion (AI) | Haan | Haan | Banda khud masla chunta hai |
| Do not drink warning | Haan | Haan | Warning nahi dikhti |
| Requests (plant ya tanker) | Haan | Haan | Button aur menu dono ghaib |
| Technician sign up | Haan | Haan | Manager khud staff jorta hai |
| Public map | Haan | Nahi | Link ghaib |
| 3D ride | Haan | Nahi | Link ghaib |

**Off ka matlab:** button ghaib, API bhi mana kare, magar purana data na mite. Sirf button chhupana control nahi hai.

## Kaun kya control karta hai

| Role | Kya kar sakta hai |
|---|---|
| Platform owner | Organization banana, kaunse features mil sakte hain. Sirf ginti dekhta hai, photo ya phone nahi |
| Organization owner | Mile hue features on/off, naam, rang, masle, target |
| Manager | Reports, team, requests |
| Technician / driver | Sirf apna kaam |

Rang chune ja sakte hain, magar laal, peela aur teal sirf status ke liye hain.

## Database (khaka, test nahi hua)

- `organizations`: id, name, slug, domain, color, kinds, allowed_features, features
- `org_id` in sab par: `water_points` (jo aage `assets` banega), `staff`, `reports`, requests
- `staff` ka role apni organization tak
- `problem_types`: org_id, kind, label, target_hours, is_unsafe, is_on. Yeh `fault_type` enum ki jagah lega, kyunke enum sab organizations ka aik hi hota hai
- `due_at` = report ka waqt + us masle ka `target_hours`
- `code` poore database ke bajaye organization ke andar unique

**Data alag rakhna:** RLS mein har policy `org_id` check kare. Service role RLS ko nahi manta, is liye har API route khud bhi `org_id` lagaye.
**Address:** website ka address batata hai kaunsi organization hai. Pehle subdomain, custom domain baad mein.

## Tarteeb
1. **Hackathon tak:** sirf Saylani asli chale. White label design mein dikhao, "ban gaya" mat kaho.
2. **Phir:** `organizations`, `org_id`, masle table se. Yeh asli data aane se pehle karna sasta hai.
3. **Phir:** feature switches aur organization settings.
4. **Phir:** truck wali kism, magar sirf jab koi asli truck company tayyar ho.
5. **Baad mein:** custom domain, billing.

## Jo abhi nahi banana
- Tanker booking aur payment. Karachi mein KWSC ki app yeh pehle se deti hai.
- Har organization ka alag app Play Store par. Web kaafi hai.
- Khud se form banane wala builder. Pehle do teen kismein pakki hon.
