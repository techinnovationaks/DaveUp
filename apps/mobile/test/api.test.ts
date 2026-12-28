import { afterEach, describe, expect, it, vi } from "vitest";
import { createApi } from "../src/lib/api";
import { LIVE_API, pickApiUrl } from "../src/lib/api-url";

const answer = (status: number, body: string) => vi.stubGlobal("fetch", vi.fn(async () => new Response(body, { status })));
const sent = () => vi.mocked(fetch).mock.calls[0]!;
afterEach(() => vi.unstubAllGlobals());

describe("pickApiUrl", () => {
  it("uses the live API in a release and never in development", () => {
    expect(pickApiUrl({ dev: false, devHost: "192.168.1.20:8081" })).toBe(LIVE_API);
    expect(pickApiUrl({ dev: true, devHost: "192.168.1.20:8081" })).toBe("http://192.168.1.20:4000");
    expect(pickApiUrl({ dev: true })).toBe("http://localhost:4000");
  });
  it("prefers the address that was set", () => {
    expect(pickApiUrl({ set: "https://test.example/api/", dev: false })).toBe("https://test.example/api");
  });
});

describe("api", () => {
  it("sends the token, and never cookies", async () => {
    answer(200, '{"ok":true}');
    const c = createApi("http://x");
    c.setToken("abc");
    expect(await c.api("/me")).toEqual({ ok: true });
    expect(sent()[0]).toBe("http://x/me");
    expect(sent()[1]).toMatchObject({ headers: { authorization: "Bearer abc" }, credentials: "omit" });
  });
  it("signs out when the signed-in token is refused", async () => {
    answer(401, '{"error":{"code":"UNAUTHORIZED","message":"Sign in"}}');
    const expired = vi.fn();
    const c = createApi("http://x", expired);
    c.setToken("abc");
    await expect(c.api("/me")).rejects.toMatchObject({ status: 401, message: "Sign in" });
    expect(expired).toHaveBeenCalledOnce();
  });
  it("does not sign out for a refused one-off token, or one already replaced", async () => {
    const expired = vi.fn();
    const c = createApi("http://x", expired);
    answer(401, "{}");
    await expect(c.api("/auth/two-factor", { token: "half" })).rejects.toMatchObject({ status: 401 });
    c.setToken("old");
    vi.stubGlobal("fetch", async () => (c.setToken("new"), new Response("{}", { status: 401 })));
    await expect(c.api("/me")).rejects.toMatchObject({ status: 401 });
    expect(expired).not.toHaveBeenCalled();
  });
  it("explains a lost connection and a page that is not JSON", async () => {
    const c = createApi("http://x");
    vi.stubGlobal("fetch", async () => { throw new TypeError("Network request failed"); });
    await expect(c.api("/me")).rejects.toMatchObject({ status: 0, code: "NETWORK" });
    answer(503, "<html>");
    await expect(c.api("/me")).rejects.toMatchObject({ status: 503, code: "ERROR" });
  });
});
