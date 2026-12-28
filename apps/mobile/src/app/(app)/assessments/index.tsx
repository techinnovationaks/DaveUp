import { useRouter } from "expo-router";
import type { AssessmentHubDto, AssessmentSummaryDto } from "@daveup/shared";
import { dueText } from "@daveup/shared";
import { BackButton, Body, Button, Card, CardTitle, ErrorText, Heading, Label, Loading, Row, Screen } from "@/components/ui";
import { useLoad } from "@/lib/use-load";
import { api, useAction } from "@/lib/session";

const answered = (a: AssessmentSummaryDto) => `${a.progress.answered} of ${a.progress.total} answered`;

/** My own assessment, the ones I owe about others, and monthly checks. */
export default function Assessments() {
  const router = useRouter();
  const hub = useLoad<AssessmentHubDto>("/assessments");
  const { busy, error, run } = useAction();
  const open = (id: string) => router.push({ pathname: "/assessments/[id]", params: { id } });
  const start = (path: string, body?: object) => run(async () => open((await api<AssessmentSummaryDto>(path, { method: "POST", body })).id));
  if (!hub.data && !hub.error) return <Loading />;
  const b = hub.data?.myTestB;
  return (
    <Screen>
      <BackButton onPress={() => router.back()} />
      <Heading sub="The same 12 areas for everyone. Answer about the last month, from what you can actually point to.">My assessments</Heading>
      <ErrorText>{error ?? hub.error}</ErrorText>
      {!hub.data ? <Button onPress={() => void hub.reload()}>Try again</Button> : null}

      {hub.data?.checks.length ? (
        <>
          <Label>Due now</Label>
          {hub.data.checks.map((c) => (
            <Row
              key={c.cycleId}
              disabled={busy}
              onPress={() => (c.assessment ? open(c.assessment.id) : void start(`/cycles/${c.cycleId}/start`))}
              title={`${c.kind === "full" ? "Full assessment" : "Monthly check"} ${c.role === "self" ? "about me" : `about ${c.person.fullName}`}`}
              sub={`${c.assessment ? answered(c.assessment) : c.kind === "full" ? "60 questions" : "12 questions, about 4 minutes"} · ${dueText(c.due)}`}
              action={c.assessment ? "Continue" : "Start"}
            />
          ))}
        </>
      ) : null}

      {hub.data ? (
        <>
          <Label>About you</Label>
          <Card>
            <CardTitle>Baseline self-assessment</CardTitle>
            <Body>
              {!b
                ? "60 questions across 12 areas, 30 about faith and 30 about impact. You can stop and continue later."
                : b.status === "submitted"
                  ? `Finished on ${new Date(b.submittedAt!).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`
                  : `${answered(b)}, ${b.progress.areasComplete} of 12 areas complete.`}
            </Body>
            {b?.status === "submitted" ? null : (
              <Button disabled={busy} onPress={() => (b ? open(b.id) : void start("/assessments", { version: "B" }))}>{b ? "Continue" : "Start the assessment"}</Button>
            )}
          </Card>
        </>
      ) : null}

      {hub.data?.testAsOwed.length ? (
        <>
          <Label>About them</Label>
          <Body>Your view of each person. They answer about themselves separately.</Body>
          {hub.data.testAsOwed.map((t) => (
            <Row
              key={t.relationshipId}
              disabled={busy}
              onPress={() => (t.assessment ? open(t.assessment.id) : void start("/assessments", { version: "A", relationshipId: t.relationshipId }))}
              title={t.disciple.fullName}
              sub={t.assessment ? answered(t.assessment) : "Not started"}
              action={t.assessment ? "Continue" : "Start"}
            />
          ))}
        </>
      ) : null}
    </Screen>
  );
}
