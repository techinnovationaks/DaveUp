import { expect, it } from "vitest";
import { joinCodeFrom } from "../src/lib/join-code";

it("reads a code however it is given", () => {
  expect(joinCodeFrom("abcd-2345 ")).toBe("ABCD2345");
  expect(joinCodeFrom("https://daveup.app/join?code=ABCD2345")).toBe("ABCD2345");
  expect(joinCodeFrom("Join us: https://daveup.app/join?x=1&code=abcd2345#top")).toBe("ABCD2345");
  expect(joinCodeFrom("")).toBe("");
});
