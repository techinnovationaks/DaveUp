"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorText, Field, H1, AuthScreen, Loading, TopBar, inputClass } from "@/components/ui";
import { api, useAction } from "@/lib/api";
import { useSession } from "@/lib/session";
import { TermsCheckbox } from "@/components/TermsCheckbox";
import { OrgTypePicker } from "@/components/OrgTypePicker";
import { ORG_TYPE_INFO, type OrgType } from "@daveup/shared";

interface Registered {
  church: { id: string; name: string; city: string; joinCode: string; status: string };
}

export default function RegisterChurch() {
  const router = useRouter();
  const { me, loading, reload } = useSession();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  // On by default when the account has an email: the organization uses the same address.
  const [sameEmail, setSameEmail] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [step, setStep] = useState<"type" | "profile">("type");
  const [orgType, setOrgType] = useState<OrgType>("church");
  const [listed, setListed] = useState(false);
  const { busy, error, run } = useAction();

  const myEmail = me?.person.email ?? "";
  // The organization's email: your own (ticked), or another address you type.
  const orgEmail = sameEmail && myEmail ? myEmail : email;

  // Create the organization, then choose its plan (the one picked on the pricing page, if any).
  const submit = () =>
    run(async () => {
      await api<Registered>("/churches", { method: "POST", body: { name: name.trim(), city: city.trim(), email: orgEmail.trim(), acceptTerms: true, orgType, listed: orgType === "church" ? true : listed } });
      await reload();
      const plan = new URLSearchParams(window.location.search).get("plan");
      router.replace(`/admin/billing/change?setup=1${plan ? `&plan=${encodeURIComponent(plan)}` : ""}`);
    });

  // Signed-out visitors create an account first, then come back here.
  useEffect(() => {
    if (!loading && !me) router.replace("/signup");
  }, [loading, me, router]);

  if (loading || !me) return <Loading />;
  const validEmail = /^\S+@\S+\.\S+$/.test(orgEmail.trim());

  if (step === "type") {
    return (
      <AuthScreen>
        <TopBar back="/start" title="Register your organization" />
        <H1 sub="Run discipleship for your organization, campus, mentees or apprentices. Same twelve areas, your words.">Create your organization</H1>
        <OrgTypePicker value={orgType} onChange={setOrgType} />
        <div className="mb-6 rounded-card border border-dashed border-surface-line px-4 py-3 text-[15px] text-ink-muted">
          The type only sets your default words. You can change it later. Churches are listed in the DaveUp organization search. Other organizations choose whether to be listed.
        </div>
        <Button onClick={() => setStep("profile")}>Continue</Button>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen>
      <TopBar back="/start" title="Register your organization" />
      <form onSubmit={(e) => (e.preventDefault(), void submit())}>
        <H1 sub="Next you choose a plan. Basic is free; paid plans can start any time.">About your organization</H1>
        <p className="mb-4 text-[15px] text-ink-muted">
          {ORG_TYPE_INFO[orgType].title} ·{" "}
          <button type="button" onClick={() => setStep("type")} className="font-semibold text-brand hover:underline">
            Change
          </button>
        </p>
        <Field label="Organization name">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="City">
          <input className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        {myEmail && (
          <label className="mb-3 flex cursor-pointer items-start gap-3 text-[15px] leading-snug text-ink">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-brand" checked={sameEmail} onChange={(e) => setSameEmail(e.target.checked)} />
            <span>
              Use my account email for the organization
              <span className="block text-[14px] text-ink-muted">{myEmail}</span>
            </span>
          </label>
        )}
        {!(sameEmail && myEmail) && (
          <Field label="Organization email" hint="For receipts and messages from DaveUp. You can change it later.">
            <input className={inputClass} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="office@yourorganization.org" />
          </Field>
        )}
        {orgType !== "church" && (
          <label className="mb-4 flex cursor-pointer items-start gap-3 text-[14px] leading-snug text-ink-muted">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-brand" checked={listed} onChange={(e) => setListed(e.target.checked)} />
            <span>List my organization in the DaveUp organization search, so people can find it and ask to join.</span>
          </label>
        )}
        <TermsCheckbox checked={agreed} onChange={setAgreed} forOrg />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy || !agreed || name.trim().length < 3 || city.trim().length < 2 || !validEmail}>
          {busy ? "Setting up…" : "Choose a plan"}
        </Button>
      </form>
    </AuthScreen>
  );
}
