import { useState } from "react";
import type { MeDto } from "@daveup/shared";
import { Button, ErrorText, Field, Heading, Screen } from "@/components/ui";
import { api, useAction, useSession } from "@/lib/session";

/** Someone who signed in without giving a name yet. */
export default function Profile() {
  const { setMe, signOut } = useSession();
  const [fullName, setFullName] = useState("");
  const { busy, error, run } = useAction();
  const save = () => run(async () => setMe(await api<MeDto>("/me", { method: "PATCH", body: { fullName: fullName.trim() } })));
  return (
    <Screen>
      <Heading sub="This is how your organization and your discipler will know you.">About you</Heading>
      <Field label="Full name" autoFocus autoComplete="name" textContentType="name" autoCapitalize="words" maxLength={120} value={fullName} onChangeText={setFullName} />
      <ErrorText>{error}</ErrorText>
      <Button disabled={busy || fullName.trim().length < 2} onPress={save}>{busy ? "Saving…" : "Continue"}</Button>
      <Button variant="ghost" disabled={busy} onPress={() => void signOut()}>Sign out</Button>
    </Screen>
  );
}
