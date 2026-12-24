// base: links ka shuru, maslan "/o/saylani".
export const basePath = (org: string) => `/o/${org}`;
export const assetPath = (base: string, code: string) => `${base}/p/${encodeURIComponent(code)}`;
export const trackPath = (base: string, token: string) => `${base}/t/${token}`;
export const requestPath = (base: string, token: string) => `${base}/r/${token}`;
export const myReportsPath = (base: string) => `${base}/my-reports`;
