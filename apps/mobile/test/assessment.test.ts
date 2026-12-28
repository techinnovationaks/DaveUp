import { describe, expect, it } from "vitest";
import { isAnswerComplete, itemsFor } from "@daveup/shared";
import { answeredCount, areaCounts, firstIn, openingStep, savedFrom, standouts, stepAfter, stepBefore, type Saved, type Step } from "../src/lib/assessment";

const full = itemsFor("B");
const check = itemsFor("B", { kind: "check", itemIndex: null, round: 1 });
const answer = (value: number | null = 3) => ({ value, noOccasion: value === null, evidence: "" });
const allOf = (qs: typeof full): Saved => Object.fromEntries(qs.map((q) => [q.id, answer()]));

/** Answer everything from the first question, the way someone taps through. */
function tapThrough(kind: "full" | "check", qs: typeof full) {
  const saved: Saved = {};
  const seen: string[] = [];
  let step: Step = { at: "question", i: 0 };
  let rounds = 0;
  for (let n = 0; n < 200 && step.at !== "review"; n++) {
    if (step.at === "question") {
      const q = qs[step.i]!;
      seen.push(q.id);
      saved[q.id] = answer();
      step = stepAfter(kind, qs, saved, step.i);
    } else {
      rounds++;
      const next = areaCounts(qs, saved).find((c) => !c.complete);
      step = next ? firstIn(qs, saved, next.area.number) : { at: "review" };
    }
  }
  return { saved, seen, rounds, step };
}

describe("an assessment", () => {
  it("asks all 60 once, in 12 rounds, then offers to submit", () => {
    const r = tapThrough("full", full);
    expect(r.seen).toEqual(full.map((q) => q.id));
    expect(r).toMatchObject({ rounds: 12, step: { at: "review" } });
    expect(Object.values(r.saved).every(isAnswerComplete)).toBe(true);
  });
  it("asks the 12 of a monthly check in a row", () => {
    const r = tapThrough("check", check);
    expect(r.seen).toHaveLength(12);
    expect(r).toMatchObject({ rounds: 0, step: { at: "review" } });
  });
  it("picks up where they stopped", () => {
    const open = { status: "in_progress", kind: "full" } as const;
    expect(openingStep(open, full, {})).toEqual({ at: "intro" });
    expect(openingStep(open, full, { [full[0]!.id]: answer() })).toEqual({ at: "rounds" });
    expect(openingStep({ ...open, kind: "check" }, check, { [check[0]!.id]: answer() })).toEqual({ at: "question", i: 1 });
    expect(openingStep(open, full, allOf(full))).toEqual({ at: "review" });
    expect(openingStep({ ...open, status: "submitted" }, full, allOf(full))).toEqual({ at: "review" });
  });
  it("comes back to a question that was skipped", () => {
    const { [check[2]!.id]: _skipped, ...rest } = allOf(check);
    expect(stepAfter("check", check, rest, 11)).toEqual({ at: "question", i: 2 });
    const { [full[1]!.id]: _s, ...others } = allOf(full);
    expect(stepAfter("full", full, others, 4)).toEqual({ at: "question", i: 1 });
    expect(firstIn(full, others, 1)).toEqual({ at: "question", i: 1 });
    expect(firstIn(full, others, 2)).toEqual({ at: "question", i: 5 });
  });
  it("goes back one question, and out of a round at its start", () => {
    expect(stepBefore("full", full, 6)).toEqual({ at: "question", i: 5 });
    expect(stepBefore("full", full, 5)).toEqual({ at: "rounds" });
    expect(stepBefore("full", full, 0)).toEqual({ at: "rounds" });
    expect(stepBefore("check", check, 0)).toEqual({ at: "intro" });
  });
  it("counts No occasion yet as answered, but not as a standout", () => {
    const five = full.slice(0, 5);
    const saved = savedFrom({ answers: five.map((q, n) => ({ itemId: q.id, value: n === 0 ? null : n - 1, noOccasion: n === 0, evidence: null })) });
    expect(answeredCount(full, saved)).toBe(5);
    expect(areaCounts(full, saved)[0]!.complete).toBe(true);
    expect(standouts(full, saved, 1)).toEqual({ best: five[4], grow: five[1] });
    expect(standouts(full, allOf(full), 1).grow).toBeNull();
    expect(standouts(full, {}, 1)).toEqual({ best: null, grow: null });
  });
});
