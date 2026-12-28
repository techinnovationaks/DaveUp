// The API client: like the web app's, but signed in with a bearer token.
import type { ApiErrorBody } from "@daveup/shared";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 20_000;
const PROBLEM = "Something went wrong. Please try again.";

export interface ApiOptions {
  method?: string;
  body?: unknown;
  /** Use this token instead of the signed-in one (the second step of signing in). */
  token?: string;
}

/** `onExpired` is called when the API no longer accepts the signed-in token. */
export function createApi(baseUrl: string, onExpired: () => void = () => {}) {
  let current: string | null = null;

  async function api<T>(path: string, o: ApiOptions = {}): Promise<T> {
    const token = o.token ?? current;
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
    let status: number, ok: boolean, text: string;
    try {
      const res = await fetch(baseUrl + path, {
        method: o.method ?? "GET",
        headers: {
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...(o.body !== undefined ? { "content-type": "application/json" } : {}),
        },
        body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
        // The API also sets the web app's cookie. The token is the only sign-in here.
        credentials: "omit",
        signal: stop.signal,
      });
      ({ status, ok } = res);
      text = await res.text();
    } catch {
      throw new ApiError(0, "NETWORK", "We can't reach DaveUp. Check your connection and try again.");
    } finally {
      clearTimeout(timer);
    }
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // A page from something in between, not an answer from the API.
      throw new ApiError(ok ? 502 : status, "ERROR", PROBLEM);
    }
    if (!ok) {
      // A late answer to an old token must not sign out a newer one.
      if (status === 401 && !o.token && token && token === current) onExpired();
      const err = (data as ApiErrorBody | null)?.error;
      throw new ApiError(status, err?.code ?? "ERROR", err?.message ?? PROBLEM);
    }
    return data as T;
  }

  return { api, setToken: (t: string | null) => void (current = t) };
}
