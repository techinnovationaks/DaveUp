"use client";
import Link from "next/link";

/** "I agree to the Terms and Conditions and Privacy Policy", required before signing up or creating an organization. */
export function TermsCheckbox({ checked, onChange, forOrg = false }: { checked: boolean; onChange: (v: boolean) => void; forOrg?: boolean }) {
  return (
    <label className="mb-4 flex cursor-pointer items-start gap-3 text-[14px] leading-snug text-ink-muted">
      <input
        type="checkbox"
        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-surface-line accent-brand"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        required
      />
      <span>
        I agree to the{" "}
        <Link href="/terms" target="_blank" className="font-semibold text-brand hover:underline">
          Terms and Conditions
        </Link>{" "}
        and{" "}
        <Link href="/privacy" target="_blank" className="font-semibold text-brand hover:underline">
          Privacy Policy
        </Link>
        {forOrg ? " for my organization and its members." : "."}
      </span>
    </label>
  );
}
