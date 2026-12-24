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
| Organization owner | Mile hue features on/off, naam, masle, target |
| Manager | Reports, team, requests |
| Technician / driver | Sirf apna kaam |

Rang har organization ka aik hi hai (`#2459F2`), chuna nahi ja sakta. Laal, peela aur teal sirf status ke liye hain.

## Database, address aur tarteeb
`ARCHITECTURE.md` section 3, 4 aur 10 mein. Yeh file sirf faislon ki wajah likhti hai.

## Jo abhi nahi banana
- Tanker booking aur payment. Karachi mein KWSC ki app yeh pehle se deti hai.
- Har organization ka alag app Play Store par. Web kaafi hai.
- Khud se form banane wala builder. Pehle do teen kismein pakki hon.
