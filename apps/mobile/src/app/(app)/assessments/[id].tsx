import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { ASSESSMENT_INTRO, DOMAIN_LABEL, SCALE, getArea, isAnswerComplete, itemsFor, type AssessmentDetailDto, type Question } from "@daveup/shared";
import { BackButton, Body, Button, Card, CardTitle, ErrorText, Field, Heading, Label, Loading, ProgressBar, Row, Screen } from "@/components/ui";
import { BLANK, answeredCount, areaCounts, firstIn, openingStep, savedFrom, standouts, stepAfter, stepBefore, type Draft, type Saved, type Step } from "@/lib/assessment";
import { api, useAction } from "@/lib/session";
import { color, radius } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function Assessment() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, error, reload } = useLoad<AssessmentDetailDto>(`/assessments/${id}`);
  if (data) return <Flow key={`${id}:${data.status}`} a={data} reload={reload} />;
  if (!error) return <Loading />;
  return (
    <Screen>
      <BackButton onPress={() => router.back()} />
      <ErrorText>{error}</ErrorText>
      <Button onPress={() => void reload()}>Try again</Button>
    </Screen>
  );
}

/** Swiping back from a question would leave without saving its answer. */
const SWIPE_OFF = { gestureEnabled: false };
const SWIPE_ON = { gestureEnabled: true };

function Flow({ a, reload }: { a: AssessmentDetailDto; reload: () => Promise<void> }) {
  const router = useRouter();
  const qs = useMemo(() => itemsFor(a.version, { kind: a.kind, itemIndex: a.itemIndex, round: a.checkRound }), [a.version, a.kind, a.itemIndex, a.checkRound]);
  const [saved, setSaved] = useState<Saved>(() => savedFrom(a));
  const [step, setStep] = useState<Step>(() => openingStep(a, qs, saved));
  const { busy, error, run } = useAction();

  const isCheck = a.kind === "check";
  const self = a.version === "B";
  const name = a.subject.fullName.trim().split(/\s+/)[0] ?? "";
  const counts = areaCounts(qs, saved);
  const roundsDone = counts.filter((c) => c.complete).length;
  const next = counts.find((c) => !c.complete);
  const left = qs.length - answeredCount(qs, saved);
  const exit = () => router.back();
  const navigation = useNavigation();
  const asking = step.at === "question";
  useEffect(() => navigation.setOptions(asking ? SWIPE_OFF : SWIPE_ON), [navigation, asking]);
  const goTo = (area: number) => setStep(firstIn(qs, saved, area));

  if (step.at === "question")
    return (
      <QuestionScreen
        key={qs[step.i]!.id}
        a={a}
        q={qs[step.i]!}
        saved={saved}
        segments={isCheck ? qs : qs.filter((q) => q.area === qs[step.i]!.area)}
        name={name}
        onSaved={(d) => setSaved((s) => ({ ...s, [qs[step.i]!.id]: d }))}
        onNext={(d) => setStep(stepAfter(a.kind, qs, { ...saved, [qs[step.i]!.id]: d }, step.i))}
        onBack={() => setStep(stepBefore(a.kind, qs, step.i))}
        onExit={exit}
      />
    );

  if (step.at === "intro")
    return (
      <Screen key="intro">
        <BackButton onPress={exit} />
        <Heading sub={ASSESSMENT_INTRO.purpose}>
          {isCheck ? (self ? "Your monthly check" : `Monthly check about ${name}`) : a.cycleNumber ? (self ? "Your full assessment" : `Full assessment about ${name}`) : self ? "Your baseline assessment" : `Your view of ${name}`}
        </Heading>
        <Card>
          <CardTitle>Important</CardTitle>
          <Body>{ASSESSMENT_INTRO.important}</Body>
        </Card>
        <Card>
          <Body>{ASSESSMENT_INTRO.window}</Body>
          <Body>{isCheck ? "12 questions, one from each area, about 4 minutes. Your progress saves as you go." : "60 questions, 5 in each of 12 areas. Your progress saves as you go."}</Body>
          <Body>Each question is tagged Priest (your walk with God) or King (your work and impact in the world). You get a score for each, never one overall grade.</Body>
          <Body>Choose “No occasion yet” when there has been no opportunity. It does not count against you.</Body>
          <Body>{`${self ? "Your discipler answers about you separately." : `${name} answers about themselves separately.`} You see the comparison together once you have both finished.`}</Body>
        </Card>
        <Button onPress={() => setStep(isCheck ? { at: "question", i: 0 } : { at: "rounds" })}>{isCheck ? "Start the check" : "See the 12 rounds"}</Button>
      </Screen>
    );

  if (step.at === "rounds")
    return (
      <Screen key="rounds">
        <BackButton onPress={exit} />
        <Heading sub="Five questions each, about 2 minutes. Do one or do several. Your progress is saved after every question.">12 short rounds</Heading>
        <Card>
          <CardTitle>{`${roundsDone} of 12 rounds done`}</CardTitle>
          <ProgressBar value={roundsDone / 12} label={`${roundsDone} of 12 rounds done`} />
          {next ? <Body>{`About ${(12 - roundsDone) * 2} minutes left`}</Body> : null}
        </Card>
        <View style={s.grid}>
          {counts.map(({ area, answered, total, complete }) => {
            const current = next?.area.number === area.number;
            return (
              <Pressable
                key={area.number}
                accessibilityRole="button"
                accessibilityLabel={`Round ${area.number}, ${area.name}, ${complete ? "done" : `${answered} of ${total} answered`}`}
                onPress={() => goTo(area.number)}
                style={({ pressed }) => [s.tile, current && s.tileNow, complete && s.tileDone, pressed && s.pressed]}
              >
                <Text style={[s.tileNumber, complete && s.ok]}>{complete ? "✓" : area.number}</Text>
                <Text style={[s.tileName, complete && s.ok]} numberOfLines={2}>{area.shortName}</Text>
                {answered > 0 && !complete ? <Text style={s.small}>{`${answered} of ${total}`}</Text> : null}
              </Pressable>
            );
          })}
        </View>
        {next ? (
          <>
            <Body>{`Suggested pace: three rounds today, the rest this week. ${self ? "Your relationship with your discipler starts when all 12 are done and they have finished theirs." : `Your relationship with ${name} starts when you have both finished.`}`}</Body>
            <View style={s.gap} />
            <Button onPress={() => goTo(next.area.number)}>{roundsDone === 0 && next.answered === 0 ? "Start round 1" : `Continue with round ${next.area.number}`}</Button>
          </>
        ) : (
          <Button onPress={() => setStep({ at: "review" })}>Review and submit</Button>
        )}
      </Screen>
    );

  if (step.at === "roundDone") {
    const area = getArea(step.area);
    const { best, grow } = standouts(qs, saved, step.area);
    return (
      <Screen key={`done${step.area}`}>
        <BackButton onPress={() => setStep({ at: "rounds" })} />
        <Heading sub={area.tagline}>{area.name}</Heading>
        <Card>
          <CardTitle>{`Round complete · ${roundsDone} of 12`}</CardTitle>
          <ProgressBar value={roundsDone / 12} label={`${roundsDone} of 12 rounds done`} />
        </Card>
        {best ? (
          <Card>
            <CardTitle>What stood out</CardTitle>
            <Body>{`Strongest here: “${best.text}”`}</Body>
            {grow ? <Body>{`A next step: pick one small way to grow in “${grow.text}” this week.`}</Body> : null}
          </Card>
        ) : null}
        {next ? (
          <>
            <Button onPress={() => goTo(next.area.number)}>{`Next: round ${next.area.number}, ${next.area.shortName}`}</Button>
            <Button variant="ghost" onPress={exit}>Continue another time</Button>
          </>
        ) : (
          <>
            <Body>That was the last round. Review your answers and submit.</Body>
            <Button onPress={() => setStep({ at: "review" })}>Review and submit</Button>
          </>
        )}
      </Screen>
    );
  }

  if (a.status === "submitted")
    return (
      <Screen key="submitted">
        <BackButton onPress={exit} />
        <Heading sub={self ? "Your answers are saved. The comparison opens when your discipler has finished their view of you too." : `Your view of ${name} is saved. The comparison opens when ${name} has finished too.`}>{isCheck ? "Your check is in" : "All 12 rounds done"}</Heading>
        <Card>
          <CardTitle>Submitted</CardTitle>
          <Body>{`${answeredCount(qs, saved)} of ${qs.length} answered`}</Body>
        </Card>
        <Button onPress={() => router.dismissTo("/")}>Go to Home</Button>
      </Screen>
    );

  const submit = () =>
    run(async () => {
      await api(`/assessments/${a.id}/submit`, { method: "POST" });
      await reload();
    });
  return (
    <Screen key="review">
      <BackButton onPress={() => (isCheck ? exit() : setStep({ at: "rounds" }))} disabled={busy} />
      <Heading sub="Check every area is complete, then submit. You cannot change answers after submitting.">Ready to submit?</Heading>
      {counts.map(({ area, answered, total, complete }) => (
        <Row key={area.number} disabled={busy} onPress={() => goTo(area.number)} title={`${area.number}. ${area.name}`} action={complete ? "Complete" : `${answered} of ${total}`} />
      ))}
      <ErrorText>{error}</ErrorText>
      <Button disabled={busy || left > 0} onPress={submit}>{busy ? "Submitting…" : left ? `${left} ${left === 1 ? "question" : "questions"} left` : "Submit"}</Button>
    </Screen>
  );
}

interface QuestionProps {
  a: AssessmentDetailDto;
  q: Question;
  saved: Saved;
  /** The questions on the progress line: this round, or the whole check. */
  segments: Question[];
  name: string;
  onSaved: (d: Draft) => void;
  onNext: (d: Draft) => void;
  onBack: () => void;
  onExit: () => void;
}

function QuestionScreen({ a, q, saved, segments, name, onSaved, onNext, onBack, onExit }: QuestionProps) {
  const before = saved[q.id] ?? BLANK;
  const [draft, setDraft] = useState<Draft>(before);
  const [writing, setWriting] = useState(!!before.evidence);
  const { busy, error, setError, run } = useAction();
  /** Saving on the way out failed once: the next try leaves without it. */
  const giveUp = useRef(false);
  const area = getArea(q.area);
  const self = a.version === "B";
  const complete = isAnswerComplete(draft);
  const changed = draft.value !== before.value || draft.noOccasion !== before.noOccasion || draft.evidence.trim() !== before.evidence.trim();

  const change = (d: Partial<Draft>) => {
    giveUp.current = false;
    setError(null);
    setDraft((was) => ({ ...was, ...d }));
  };
  const save = async () => {
    const evidence = draft.evidence.trim();
    await api(`/assessments/${a.id}/answers/${q.id}`, { method: "PUT", body: { value: draft.noOccasion ? null : draft.value, noOccasion: draft.noOccasion, evidence: evidence || undefined } });
    const kept = { ...draft, evidence };
    onSaved(kept);
    return kept;
  };
  const next = () => run(async () => onNext(await save()));
  /** Leave without losing an answer they chose. */
  const leave = (go: () => void) =>
    run(async () => {
      if (complete && changed && !giveUp.current) {
        giveUp.current = true;
        try {
          await save();
        } catch (e) {
          throw new Error(`${e instanceof Error ? e.message : "This answer was not saved."} Go back again to leave without saving this answer.`);
        }
      }
      go();
    });

  // Android's back button goes one question back, not out of the assessment.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!busy) void leave(onBack);
      return true;
    });
    return () => sub.remove();
  });

  return (
    <Screen>
      <View style={s.top}>
        <BackButton onPress={() => void leave(onBack)} disabled={busy} />
        <Text style={s.small}>{a.kind === "check" ? `${q.area} of 12` : `Round ${q.area} · ${q.index} of 5`}</Text>
      </View>
      <View style={s.segments} accessible accessibilityLabel={a.kind === "check" ? `Question ${q.area} of 12` : `Question ${q.index} of 5 in round ${q.area}`}>
        {segments.map((x) => (
          <View key={x.id} style={[s.segment, saved[x.id] && s.segmentDone, x.id === q.id && s.segmentNow]} />
        ))}
      </View>
      <Text style={s.area}>{area.name}</Text>
      <Text style={s.small}>{`${DOMAIN_LABEL[q.domain].name} · ${self ? "about yourself" : `your view of ${name}`}`}</Text>
      <Text style={s.question} accessibilityRole="header">{q.text}</Text>

      <View accessibilityRole="radiogroup" accessibilityLabel="How often" style={s.options}>
        {[...SCALE].reverse().map((x) => (
          <Option key={x.value} on={!draft.noOccasion && draft.value === x.value} mark={String(x.value)} label={x.label} meaning={x.meaning} disabled={busy} onPress={() => change({ value: x.value, noOccasion: false })} />
        ))}
        <Option on={draft.noOccasion} mark="–" label="No occasion yet" meaning="There has been no opportunity. It is left out of the score." disabled={busy} onPress={() => change({ value: null, noOccasion: true })} />
      </View>

      {writing || (draft.value === 4 && !draft.noOccasion) ? (
        <Field
          label={draft.value === 4 ? "One concrete example you can point to" : "A concrete example (optional)"}
          placeholder="Only you can see this"
          multiline
          maxLength={1000}
          value={draft.evidence}
          onChangeText={(evidence) => change({ evidence })}
          editable={!busy}
        />
      ) : (
        <Button variant="ghost" disabled={busy} onPress={() => setWriting(true)}>Add an example</Button>
      )}
      <ErrorText>{error}</ErrorText>
      <Button disabled={busy || !complete} onPress={next}>{busy ? "Saving…" : "Next"}</Button>
      <Button variant="ghost" disabled={busy} onPress={() => void leave(onExit)}>Save and finish later</Button>
    </Screen>
  );
}

function Option({ on, mark, label, meaning, disabled, onPress }: { on: boolean; mark: string; label: string; meaning: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on, disabled }} accessibilityLabel={label} accessibilityHint={meaning} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.option, on && s.optionOn, pressed && s.pressed]}>
      <View style={[s.mark, on && s.markOn]}>
        <Text style={[s.markText, on && { color: color.onBrand }]}>{mark}</Text>
      </View>
      <View style={s.fill}>
        <Text style={s.optionLabel}>{label}</Text>
        {/* Only for the chosen one, so Next stays in view without scrolling. */}
        {on ? <Text style={s.small}>{meaning}</Text> : null}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  gap: { height: 12 },
  pressed: { opacity: 0.7 },
  ok: { color: color.ok },
  small: { color: color.muted, fontSize: 14, lineHeight: 19 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20 },
  tile: { width: "31%", flexGrow: 1, minHeight: 92, alignItems: "center", justifyContent: "center", gap: 3, padding: 6, borderRadius: radius.control, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  tileNow: { borderWidth: 2, borderColor: color.brandText },
  tileDone: { backgroundColor: color.okSoft, borderColor: color.okSoft },
  tileNumber: { color: color.ink, fontSize: 18, fontWeight: "800" },
  tileName: { color: color.muted, fontSize: 13, fontWeight: "600", textAlign: "center" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  segments: { flexDirection: "row", gap: 5, marginTop: 4, marginBottom: 22 },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: color.line },
  segmentDone: { backgroundColor: color.accent },
  segmentNow: { backgroundColor: color.ink },
  area: { color: color.brandText, fontSize: 16, fontWeight: "700", marginBottom: 2 },
  question: { color: color.ink, fontSize: 20, lineHeight: 28, fontWeight: "700", marginTop: 12, marginBottom: 16 },
  options: { gap: 7, marginBottom: 6 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.control, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  optionOn: { borderColor: color.brandText, backgroundColor: color.brandSoft },
  optionLabel: { color: color.ink, fontSize: 16, fontWeight: "700" },
  mark: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: color.line },
  markOn: { backgroundColor: color.brand },
  markText: { color: color.muted, fontSize: 15, fontWeight: "800" },
});
