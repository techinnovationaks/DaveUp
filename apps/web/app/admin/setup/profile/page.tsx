"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { OrgSetupDto, OrgType } from "@daveup/shared";
import { ConsoleScreen } from "@/components/ConsoleShell";
import { OrgTypePicker } from "@/components/OrgTypePicker";
import { Button, ErrorText, Field, H1, Loading, TopBar, inputClass } from "@/components/ui";
import { api, useAction, useApi } from "@/lib/api";
import { useGuard, useSession } from "@/lib/session";

/** The organization's name, city, email and type. */
export default function OrgProfile() {
  const router = useRouter();
  const { ready } = useGuard("admin");
  const { reload } = useSession();
  const setup = useApi<OrgSetupDto>(ready ? "/admin/setup" : null);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [orgType, setOrgType] = useState<OrgType>("church");
  const { busy, error, run } = useAction();

  useEffect(() => {
    const s = setup.data;
    if (!s) return;
    setName(s.name);
    setCity(s.city);
    setEmail(s.email ?? "");
    setOrgType(s.orgType);
  }, [setup.data]);

  if (!ready || setup.loading) return <Loading />;

  const save = () =>
    run(async () => {
      await api("/admin/organization", { method: "PUT", body: { name: name.trim(), city: city.trim(), email: email.trim(), orgType } });
      await reload();
      router.push("/admin/setup");
    });
  const valid = name.trim().length >= 3 && city.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(email.trim());

  return (
    <ConsoleScreen narrow>
      <TopBar back="/admin/setup" title="Organization profile" />
      <H1 sub="The type only sets your default words, such as department and cell.">Your organization</H1>
      <ErrorText>{setup.error?.message}</ErrorText>
      <form onSubmit={(e) => (e.preventDefault(), void save())}>
        <Field label="Organization name">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="City">
          <input className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        <Field label="Organization email" hint="For receipts and messages from DaveUp.">
          <input className={inputClass} type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <OrgTypePicker value={orgType} onChange={setOrgType} />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" full disabled={busy || !valid}>
          {busy ? "Saving…" : "Save"}
        </Button>
      </form>
    </ConsoleScreen>
  );
}
