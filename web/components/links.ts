// base: links ka shuru. Organization ke apne domain par khali, warna "/o/saylani".
// org: route ka hissa, jo proxy.ts apne domain par domain ka naam rakh deta hai (slug mein nuqta nahi hota).
export const basePath = (org: string) => (org.includes(".") ? "" : `/o/${org}`);
export const assetPath = (base: string, code: string) => `${base}/p/${encodeURIComponent(code)}`;
export const trackPath = (base: string, token: string) => `${base}/t/${token}`;
export const requestPath = (base: string, token: string) => `${base}/r/${token}`;
export const myReportsPath = (base: string) => `${base}/my-reports`;
