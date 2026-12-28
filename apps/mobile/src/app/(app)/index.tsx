import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { MeDto } from "@daveup/shared";
import { Body, Button, Card, CardTitle, ErrorText, Heading, Screen } from "@/components/ui";
import { Waiting } from "@/components/Waiting";
import { api, useAction, useMe, useSession } from "@/lib/session";
import { standingOf } from "@/lib/standing";
import { color, radius } from "@/lib/theme";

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
              ? "You are a member. Your assessments, growth plan and meetings are coming to the app next."
              : standing === "paused"
                ? "DaveUp has paused access for this organization. Nothing has been deleted. Please speak with its administrator."
                : "Join your organization to be paired with a discipler, mentor or coach."}
          </Body>
        </Card>
      )}
      {others.length ? (
        <View style={s.others}>
          <Text style={s.label}>{org ? "Your other organizations" : "Your organizations"}</Text>
          {others.map((m) => (
            <Pressable key={m.churchId} accessibilityRole="button" accessibilityLabel={`Open ${m.churchName}`} disabled={busy} onPress={() => void open(m.churchId)} style={({ pressed }) => [s.row, pressed && s.pressed]}>
              <View style={s.fill}>
                <Text style={s.name}>{m.churchName}</Text>
                <Text style={s.about}>{m.suspended ? "Paused" : m.status === "approved" ? m.churchCity : "Waiting for approval"}</Text>
              </View>
              <Text style={s.action}>Open</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Button variant={me.memberships.length ? "secondary" : "primary"} disabled={busy} onPress={() => router.push("/join")}>{me.memberships.length ? "Join another organization" : "Join an organization"}</Button>
      <Button variant="ghost" disabled={busy} onPress={() => run(signOut)}>Sign out</Button>
    </Screen>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  others: { marginTop: 24, marginBottom: 8, gap: 10 },
  label: { color: color.muted, fontSize: 14, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: radius.control, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  pressed: { opacity: 0.7 },
  name: { color: color.ink, fontSize: 16, fontWeight: "700" },
  about: { color: color.muted, fontSize: 14, marginTop: 2 },
  action: { color: color.brandText, fontSize: 14, fontWeight: "600" },
});
