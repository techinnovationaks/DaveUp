import { useCallback, useEffect, useState } from "react";
import type { AccessStatusDto, MembershipDto } from "@daveup/shared";
import { api, useAction, useMe, useSession } from "@/lib/session";
import { Body, Button, Card, CardTitle, ErrorText } from "./ui";

/**
 * A request to join that is not approved yet. Where the organization charges to
 * join, this only says there is an email: no price, and no link to pay.
 */
export function Waiting({ membership }: { membership: MembershipDto }) {
  const me = useMe();
  const { reload } = useSession();
  const [status, setStatus] = useState<AccessStatusDto | null>(null);
  const { busy, error, run } = useAction();
  const load = useCallback(async () => setStatus(await api<AccessStatusDto>("/access/status")), []);

  // `me` is new after every refresh, so this follows the app coming to the front.
  useEffect(() => {
    let gone = false;
    api<AccessStatusDto>("/access/status").then((s) => gone || setStatus(s), () => {});
    return () => void (gone = true);
  }, [me]);

  // Approved in the meantime: `reload` replaces this screen, and there is no status to load.
  const check = () => run(async () => void (await Promise.all([reload(), load().catch(() => {})])));
  const email = () => run(async () => setStatus(await api<AccessStatusDto>("/access/email", { method: "POST" })));
  const due = status?.state === "due";
  return (
    <>
      <Card>
        <CardTitle>{membership.churchName}</CardTitle>
        <Body>{membership.churchCity}</Body>
        <Body>
          {!due
            ? "Your request was sent. You can start once an administrator approves you."
            : status.emailedAt
              ? `There is one more step before an administrator reviews your request. We emailed it to ${status.email}.`
              : "There is one more step before an administrator reviews your request. We can email it to you."}
        </Body>
      </Card>
      <ErrorText>{error}</ErrorText>
      <Button disabled={busy} onPress={check}>{busy ? "One moment…" : "Check again"}</Button>
      {due ? <Button variant="ghost" disabled={busy} onPress={email}>{status.emailedAt ? "Send the email again" : "Email me the next step"}</Button> : null}
    </>
  );
}
