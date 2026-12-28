import { describe, expect, it } from "vitest";
import type { MeDto } from "@daveup/shared";
import { standingOf } from "../src/lib/standing";

const me = (fullName: string | null, m: { status: string; churchStatus: string } | null = null, personal = false) =>
  ({ person: { fullName }, membership: m, personal }) as unknown as MeDto;

describe("standingOf", () => {
  it("follows someone from sign-up to member", () => {
    expect(standingOf(me(null))).toBe("name");
    expect(standingOf(me("Ada Obi"))).toBe("none");
    expect(standingOf(me("Ada Obi", null, true))).toBe("personal");
    expect(standingOf(me("Ada Obi", { status: "pending", churchStatus: "verified" }))).toBe("waiting");
    expect(standingOf(me("Ada Obi", { status: "approved", churchStatus: "unverified" }))).toBe("member");
    expect(standingOf(me("Ada Obi", { status: "approved", churchStatus: "suspended" }))).toBe("paused");
  });
});
