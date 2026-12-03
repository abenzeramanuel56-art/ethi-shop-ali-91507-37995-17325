// Store subdomains: <slug>.abeniexpress.online opens that seller's store page.
export const ROOT_DOMAIN = "abeniexpress.online";
export const RESERVED_SLUGS = ["www", "admin", "api", "app", "mail", "support", "security", "updates", "store"];

export function storeSlugFromHost(host = typeof window !== "undefined" ? window.location.hostname : ""): string | null {
  const h = host.toLowerCase();
  if (!h.endsWith(`.${ROOT_DOMAIN}`)) return null;
  const sub = h.slice(0, -(ROOT_DOMAIN.length + 1));
  if (!sub || sub.includes(".") || RESERVED_SLUGS.includes(sub)) return null;
  return sub;
}

export function storeUrl(slug: string): string {
  return `https://${slug}.${ROOT_DOMAIN}`;
}
