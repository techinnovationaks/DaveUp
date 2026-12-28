// Where someone is in an assessment, and what comes next. The full assessment
// runs as 12 rounds of 5 questions (one round per area); a monthly check is 12
// questions in a row.
import { AREAS, isAnswerComplete, type AssessmentDetailDto, type Question } from "@daveup/shared";

export interface Draft {
  value: number | null;
  noOccasion: boolean;
  evidence: string;
}
export const BLANK: Draft = { value: null, noOccasion: false, evidence: "" };
/** Answers the API has, by question. */
export type Saved = Record<string, Draft>;

export type Step = { at: "intro" } | { at: "rounds" } | { at: "question"; i: number } | { at: "roundDone"; area: number } | { at: "review" };

export const savedFrom = (a: Pick<AssessmentDetailDto, "answers">): Saved =>
  Object.fromEntries(a.answers.map((x) => [x.itemId, { value: x.value, noOccasion: x.noOccasion, evidence: x.evidence ?? "" }]));

const open = (saved: Saved) => (q: Question) => !saved[q.id] || !isAnswerComplete(saved[q.id]!);
export const answeredCount = (qs: Question[], saved: Saved): number => qs.filter((q) => !open(saved)(q)).length;

/** Answered and total for each area, in order. */
export function areaCounts(qs: Question[], saved: Saved) {
  return AREAS.map((area) => {
    const items = qs.filter((q) => q.area === area.number);
    const answered = answeredCount(items, saved);
    return { area, answered, total: items.length, complete: answered === items.length };
  });
}

/** The first unanswered question of an area, or its first when all are answered. */
export function firstIn(qs: Question[], saved: Saved, area: number): Step {
  const unanswered = qs.findIndex((q) => q.area === area && open(saved)(q));
  return { at: "question", i: unanswered === -1 ? qs.findIndex((q) => q.area === area) : unanswered };
}

/** Opening an assessment: pick up where they stopped. */
export function openingStep(a: Pick<AssessmentDetailDto, "status" | "kind">, qs: Question[], saved: Saved): Step {
  if (a.status === "submitted") return { at: "review" };
  if (answeredCount(qs, saved) === 0) return { at: "intro" };
  const next = qs.findIndex(open(saved));
  if (next === -1) return { at: "review" };
  return a.kind === "check" ? { at: "question", i: next } : { at: "rounds" };
}

/** After question `i` is saved (and is in `saved`). */
export function stepAfter(kind: AssessmentDetailDto["kind"], qs: Question[], saved: Saved, i: number): Step {
  const isOpen = open(saved);
  if (kind === "full") {
    const area = qs[i]!.area;
    const inRound = qs.findIndex((q) => q.area === area && isOpen(q));
    return inRound === -1 ? { at: "roundDone", area } : { at: "question", i: inRound };
  }
  // The next one still open, then any gap before it.
  const later = qs.findIndex((q, n) => n > i && isOpen(q));
  const next = later === -1 ? qs.findIndex(isOpen) : later;
  return next === -1 ? { at: "review" } : { at: "question", i: next };
}

export function stepBefore(kind: AssessmentDetailDto["kind"], qs: Question[], i: number): Step {
  if (kind === "full") return qs[i - 1]?.area === qs[i]!.area ? { at: "question", i: i - 1 } : { at: "rounds" };
  return i === 0 ? { at: "intro" } : { at: "question", i: i - 1 };
}

/** What stood out in a finished round: the highest answer, and the lowest when it is lower. */
export function standouts(qs: Question[], saved: Saved, area: number): { best: Question | null; grow: Question | null } {
  const scored = qs.filter((q) => q.area === area).flatMap((q) => (saved[q.id] && !saved[q.id]!.noOccasion && saved[q.id]!.value !== null ? [{ q, v: saved[q.id]!.value! }] : []));
  if (!scored.length) return { best: null, grow: null };
  const best = scored.reduce((a, b) => (b.v > a.v ? b : a));
  const grow = scored.reduce((a, b) => (b.v < a.v ? b : a));
  return { best: best.q, grow: grow.v < best.v ? grow.q : null };
}
