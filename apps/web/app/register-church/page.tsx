"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorText, Field, H1, AuthScreen, Loading, TopBar, inputClass } from "@/components/ui";
import { api, useAction } from "@/lib/api";
import { useSession } from "@/lib/session";
import { TermsCheckbox } from "@/components/TermsCheckbox";

interface Registered {
  church: { id: string; name: string; city: string; joinCode: string; status: string };
}

export default function RegisterChurch() {
  const router = useRouter();
  const { me, loading, reload } = useSession();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const { busy, error, run } = useAction();

  // The organization's email starts as your own.
  useEffect(() => {
    if (me?.person.email && !email) setEmail(me.person.email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  // Create the organization, then choose its plan (the one picked on the pricing page, if any).
  const submit = () =>
    run(async () => {
      await api<Registered>("/churches", { method: "POST", body: { name: name.trim(), city: city.trim(), email: email.trim(), acceptTerms: true } });
      await reload();
      const plan = new URLSearchParams(window.location.search).get("plan");
      router.replace(`/admin/billing/change${plan ? `?plan=${encodeURIComponent(plan)}` : ""}`);
    });

  // Signed-out visitors create an account first, then come back here.
  useEffect(() => {
    if (!loading && !me) router.replace("/signup");
  }, [loading, me, router]);

  if (loading || !me) return <Loading />;
  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());

  return (
    <AuthScreen>
      <TopBar back="/start" title="Register your organization" />
      <form onSubmit={(e) => (e.preventDefault(), void submit())}>
        <H1 sub="Next you choose a plan. Basic is free; paid plans can start any time.">About your organization</H1>
        <Field label="Organization name">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="City">
          <input className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        <Field label="Organization email" hint="For receipts and messages from DaveUp. You can change it later.">
          <input className={inputClass} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="office@yourorganization.org" />
        </Field>
        <TermsCheckbox checked={agreed} onChange={setAgreed} forOrg />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy || !agreed || name.trim().length < 3 || city.trim().length < 2 || !validEmail}>
          {busy ? "Setting up…" : "Choose a plan"}
        </Button>
      </form>
    </AuthScreen>
  );
}
