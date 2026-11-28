"use client";
import Link from "next/link";
import type { OrgSetupDto } from "@daveup/shared";
import { ConsoleScreen } from "@/components/ConsoleShell";
import { Card, ErrorText, H1, Loading } from "@/components/ui";
import { useApi } from "@/lib/api";
import { useGuard } from "@/lib/session";
import { minutesLeft, setupDone, stepInfo } from "@/lib/setup";

/** The administrator's setup checklist. Every step is worked out from what is really in the organization. */
export default function Setup() {
  const { ready } = useGuard("admin");
  const setup = useApi<OrgSetupDto>(ready ? "/admin/setup" : null);
  if (!ready || setup.loading) return <Loading />;
  const s = setup.data;
  if (!s) return <ConsoleScreen narrow><ErrorText>{setup.error?.message}</ErrorText></ConsoleScreen>;

  const done = setupDone(s);
  const total = s.steps.length;
  const left = minutesLeft(s);
  const whole = s.orgType === "church" ? "the whole church" : "everyone";

  return (
    <ConsoleScreen narrow>
      <p className="text-[15px] text-ink-muted">{s.name}</p>
      <H1>Set up your organization</H1>

      <Card className="mb-3">
        <div className="flex items-start justify-between gap-4">
          <p className="text-[20px] font-extrabold text-ink">
            {done} of {total} steps done
          </p>
          {left > 0 && <p className="shrink-0 text-[14px] text-ink-muted">About {left} minutes left</p>}
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-line" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(done / total) * 100}%` }} />
        </div>
        <p className="mt-3 text-[15px] text-ink-muted">Start small. Go live with one pilot group first, then invite {whole}.</p>
      </Card>

      <Card className="mb-4 !p-0">
        <ol className="divide-y divide-surface-line">
          {s.steps.map((step, i) => {
            const info = stepInfo(s, step.key);
            return (
              <li key={step.key}>
                <Link href={info.href} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface">
                  {step.done ? (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ok text-white" aria-label="Done">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M5 12l5 5 9-10" />
                      </svg>
                    </span>
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-brand-line text-[15px] font-bold text-ink">{i + 1}</span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-bold text-ink">{info.title}</span>
                    <span className="block text-[15px] text-ink-muted">{step.status}</span>
                  </span>
                  {!step.done && <span className="shrink-0 text-[14px] text-ink-muted">{step.minutes} min</span>}
                </Link>
              </li>
            );
          })}
        </ol>
      </Card>

      <Card tone="dashed" className="mb-6">
        <p className="text-[15px] text-ink-muted">Billing and approvals stay separate. Administrators own billing. Leaders approve disciplers.</p>
      </Card>

      <p className="text-center">
        <Link href="/admin" className="text-[16px] font-bold text-brand hover:underline">
          Skip to the {s.orgType === "church" ? "church" : "organization"} overview
        </Link>
      </p>
    </ConsoleScreen>
  );
}
