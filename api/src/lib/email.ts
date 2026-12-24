import nodemailer from "nodemailer";
import { config } from "../config";

// Sirf development aur tests mein: email kahin nahi jati, yahan jama hoti hai aur API ke log mein dikhti hai.
export const devOutbox: { to: string; subject: string; text: string }[] = [];

export const hasSmtp = !!(config.SMTP_HOST && config.SMTP_USER && config.SMTP_PASS);
export const canEmail = () => hasSmtp || !config.isProd;

const transport = hasSmtp
  ? nodemailer.createTransport({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
      secure: config.SMTP_PORT === 465,
      requireTLS: true, // 587 par bhi password khula na jaye
      auth: { user: config.SMTP_USER, pass: config.SMTP_PASS },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 10_000,
    })
  : null;

// Sample staff ke address asli nahi: un par bhejne se sirf bounce aate hain aur hamari email spam mein jane lagti hai.
const isFake = (to: string) => /[@.](test|example|invalid|localhost)$|@example\.(com|org|net)$/i.test(to);

export async function sendEmail(to: string, subject: string, text: string) {
  if (!transport || isFake(to)) {
    if (config.isProd) return false;
    devOutbox.push({ to, subject, text });
    if (!process.env.VITEST) console.log(`[email, bheji nahi gayi] ${to}: ${subject}\n${text}`);
    return true;
  }
  try {
    await transport.sendMail({ from: config.EMAIL_FROM ?? config.SMTP_USER, to, subject, text });
    return true;
  } catch (error) {
    console.error("email failed", error instanceof Error ? error.message : error);
    return false;
  }
}
