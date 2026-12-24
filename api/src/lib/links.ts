import { config } from "../config";

// Email mein jane wale link: organization ka apna domain, warna platform ka.
export const webUrl = (org: { domains: string[] }) =>
  config.isProd && org.domains[0] ? `https://${org.domains[0]}` : config.WEB_URL.replace(/\/+$/, "");
