import { useRouter } from "expo-router";
import type { MeDto } from "@daveup/shared";
import { Body, Button, Card, CardTitle, ErrorText, Heading, Label, Row, Screen } from "@/components/ui";
import { Waiting } from "@/components/Waiting";
import { api, useAction, useMe, useSession } from "@/lib/session";
import { standingOf } from "@/lib/standing";

// Nothing here may mention a price or paying: the stores do not allow an app to
// send people to pay elsewhere. See "Mobile app" in the README.
export default function Home() {
  const me = useMe();
  const router = useRouter();
  const { signOut, setMe } = useSession();
  const { busy, error, run } = useAction();
  if (!me?.person.fullName) return null;
  const standing = standingOf(me);
  const org = me.membership;
  const others = me.memberships.filter((m) => m.churchId !== org?.churchId);
  const open = (churchId: string) => run(async () => setMe(await api<MeDto>("/me/organization", { method: "POST", body: { churchId } })));

  return (
    <Screen>
      <Heading sub={me.person.email}>{`Hello, ${me.person.preferredName || me.person.fullName.split(/\s+/)[0]}`}</Heading>
      {standing === "waiting" ? (
        <Waiting key={org!.churchId} membership={org!} />
      ) : (
        <Card>
          <CardTitle>{org?.churchName ?? (standing === "personal" ? "Personal use" : "Find your people")}</CardTitle>
          <Body>
            {standing === "member"
              ? "Your growth plan and meetings are coming to the app next."
              : standing === "paused"
                ? "DaveUp has paused access for this organization. Nothing has been deleted. Please speak with its administrator."
                : "Join your organization to be paired with a discipler, mentor or coach."}
          </Body>
        </Card>
      )}
      {standing === "member" ? <Row onPress={() => router.push("/assessments")} title="12-area assessment" sub="Your baseline and monthly checks" action="Open" /> : null}
      {others.length ? (
        <>
          <Label>{org ? "Your other organizations" : "Your organizations"}</Label>
          {others.map((m) => (
            <Row key={m.churchId} disabled={busy} onPress={() => void open(m.churchId)} title={m.churchName} sub={m.suspended ? "Paused" : m.status === "approved" ? m.churchCity : "Waiting for approval"} action="Open" />
          ))}
        </>
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Button variant={me.memberships.length ? "secondary" : "primary"} disabled={busy} onPress={() => router.push("/join")}>{me.memberships.length ? "Join another organization" : "Join an organization"}</Button>
      <Button variant="ghost" disabled={busy} onPress={() => run(signOut)}>Sign out</Button>
    </Screen>
  );
}
