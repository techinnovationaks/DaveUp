import type { MeDto } from "@daveup/shared";

/** How far through joining a person is: what the first screen should show. */
export type Standing = "name" | "personal" | "none" | "waiting" | "paused" | "member";

export function standingOf(me: MeDto): Standing {
  if (!me.person.fullName) return "name";
  if (!me.membership) return me.personal ? "personal" : "none";
  if (me.membership.churchStatus === "suspended") return "paused";
  return me.membership.status === "approved" ? "member" : "waiting";
}
