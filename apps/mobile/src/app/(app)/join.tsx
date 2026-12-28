import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { AccessStatusDto, ChurchLookupDto, MeDto, OrganizationSearchDto } from "@daveup/shared";
import { BackButton, Body, Button, Card, CardTitle, ErrorText, Field, Heading, Screen, Segmented } from "@/components/ui";
import { joinCodeFrom } from "@/lib/join-code";
import { api, useAction, useSession } from "@/lib/session";
import { color, radius } from "@/lib/theme";

type Mode = "search" | "code";
type Chosen = { via: "code"; code: string; org: ChurchLookupDto } | { via: "search"; org: OrganizationSearchDto };

/**
 * Ask to join an organization: search for it, or use its code or invitation link.
 * The API also sends what an organization charges. The app never shows it: see
 * "Mobile app" in the README. Those people get an email to finish on the web.
 */
export default function Join() {
  const router = useRouter();
  const { setMe } = useSession();
  const [mode, setMode] = useState<Mode>("search");
  const [q, setQ] = useState("");
  const [code, setCode] = useState("");
  const [results, setResults] = useState<OrganizationSearchDto[] | null>(null);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const { busy, error, setError, run } = useAction();

  const search = () => run(async () => setResults(await api<OrganizationSearchDto[]>(`/organizations/search?q=${encodeURIComponent(q.trim())}`)));
  const lookup = () =>
    run(async () => {
      const c = joinCodeFrom(code);
      setChosen({ via: "code", code: c, org: await api<ChurchLookupDto>(`/churches/lookup?code=${encodeURIComponent(c)}`) });
    });
  const join = (to: Chosen) =>
    run(async () => {
      const me =
        to.via === "code"
          ? await api<MeDto>("/churches/join", { method: "POST", body: { code: to.code } })
          : await api<MeDto>(`/organizations/${to.org.id}/join`, { method: "POST", body: {} });
      // The request is in either way: if this fails, the next screen offers the email again.
      if (to.org.accessFee && me.membership?.status === "pending") await api<AccessStatusDto>("/access/email", { method: "POST" }).catch(() => {});
      setMe(me);
      router.dismissTo("/");
    });

  if (chosen) {
    const { org } = chosen;
    const again = () => (setChosen(null), setError(null));
    return (
      <Screen>
        <BackButton onPress={again} disabled={busy} />
        <Heading>Ask to join?</Heading>
        <Card>
          <CardTitle>{org.name}</CardTitle>
          <Body>{org.city}</Body>
        </Card>
        <Body>
          {org.accessFee
            ? `${org.name} has one more step before an administrator reviews your request. We will email it to you. Administrators will see your name and contact details.`
            : `An administrator of ${org.name} will review your request. They will see your name and contact details.`}
        </Body>
        <View style={s.gap} />
        <ErrorText>{error}</ErrorText>
        <Button disabled={busy} onPress={() => void join(chosen)}>{busy ? "Sending…" : "Ask to join"}</Button>
        <Button variant="ghost" disabled={busy} onPress={again}>Not the right one? Look again</Button>
      </Screen>
    );
  }

  const canSearch = q.trim().length >= 2 && !busy;
  const canLookup = joinCodeFrom(code).length >= 4 && !busy;
  return (
    <Screen>
      <BackButton onPress={() => router.back()} />
      <Heading sub="Find your organization, fellowship or group on DaveUp.">Join an organization</Heading>
      <Segmented<Mode>
        value={mode}
        onChange={(m) => (setMode(m), setError(null))}
        options={[
          { value: "search", label: "Search" },
          { value: "code", label: "I have a code" },
        ]}
      />
      {mode === "search" ? (
        <>
          <Field label="Name or city" value={q} onChangeText={setQ} autoCorrect={false} maxLength={80} returnKeyType="search" onSubmitEditing={() => canSearch && void search()} />
          <ErrorText>{error}</ErrorText>
          <Button disabled={!canSearch} onPress={search}>{busy ? "Searching…" : "Search"}</Button>
          <View style={s.gap} />
          {results?.length === 0 ? <Body center>No organizations found. Check the spelling, or ask for the organization's code.</Body> : null}
          {results?.map((o) => (
            <Pressable
              key={o.id}
              accessibilityRole="button"
              accessibilityState={{ disabled: o.mine }}
              accessibilityLabel={`${o.name}, ${o.city}${o.verified ? ", verified" : ""}${o.mine ? ", already joined or asked" : ""}`}
              disabled={o.mine || busy}
              onPress={() => (setError(null), setChosen({ via: "search", org: o }))}
              style={({ pressed }) => [s.row, (pressed || o.mine) && s.dim]}
            >
              <View style={s.initial}>
                <Text style={s.initialText}>{o.name.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={s.fill}>
                <Text style={s.name} numberOfLines={2}>{o.name}</Text>
                <Text style={s.about}>{`${o.city} · ${o.members} ${o.members === 1 ? "member" : "members"}${o.verified ? " · Verified" : ""}`}</Text>
              </View>
              <Text style={s.action}>{o.mine ? "Added" : "Join"}</Text>
            </Pressable>
          ))}
        </>
      ) : (
        <>
          <Field label="Code or invitation link" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} autoComplete="off" returnKeyType="go" onSubmitEditing={() => canLookup && void lookup()} />
          <ErrorText>{error}</ErrorText>
          <Button disabled={!canLookup} onPress={lookup}>{busy ? "Checking…" : "Find my organization"}</Button>
          <View style={s.gap} />
          <Body>Get the code from your organization's office, a notice or an invitation link.</Body>
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  gap: { height: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, marginBottom: 10, borderRadius: radius.control, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  dim: { opacity: 0.6 },
  initial: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: color.brand },
  initialText: { color: color.onBrand, fontSize: 18, fontWeight: "700" },
  name: { color: color.ink, fontSize: 16, fontWeight: "700" },
  about: { color: color.muted, fontSize: 14, marginTop: 2 },
  action: { color: color.brandText, fontSize: 14, fontWeight: "600" },
});
