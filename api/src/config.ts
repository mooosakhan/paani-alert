import { z } from "zod";

const isProd = process.env.NODE_ENV === "production";
// Computer par baghair setup ke chale, magar live server par asli secret ke baghair start hi na ho.
const secret = (dev: string) => (isProd ? z.string().min(32) : z.string().min(1).default(dev));

const env = z
  .object({
    PORT: z.coerce.number().default(4000),
    MONGODB_URI: isProd ? z.string().min(1) : z.string().default("mongodb://127.0.0.1:27017/paani_alert_dev"),
    JWT_SECRET: secret("dev-only-jwt-secret"),
    PHOTO_SECRET: secret("dev-only-photo-secret"),
    PROXY_SECRET: secret("dev-only-proxy-secret"),
    // Yeh teeno na hon to bhi sab chalta hai: AI ki tajweez nahi aati, aur invite link haath se bheja jata hai.
    GEMINI_API_KEY: z.string().optional(),
    GEMINI_MODEL: z.string().default("gemini-flash-latest"),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().default(465),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    EMAIL_FROM: z.string().optional(), // na ho to SMTP_USER
    WEB_URL: z.url().default("http://localhost:3000"), // email wale links ke liye
  })
  // .env mein khali chhori hui value ko "nahi di" samjho
  .parse(Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== "")));

export const config = { ...env, isProd };
