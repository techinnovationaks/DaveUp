export const LIVE_API = "https://daveup.app/api";

/**
 * Where the API is. A development app uses the computer it was loaded from,
 * never the live site by accident; `devHost` is that computer, "192.168.1.20:8081".
 */
export function pickApiUrl(o: { set?: string; dev: boolean; devHost?: string | null }): string {
  if (o.set) return o.set.replace(/\/+$/, "");
  if (!o.dev) return LIVE_API;
  const host = o.devHost?.replace(/:\d+$/, "") || "localhost";
  return `http://${host}:4000`;
}
