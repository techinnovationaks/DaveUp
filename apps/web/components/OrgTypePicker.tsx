"use client";
import { ORG_TYPES, ORG_TYPE_INFO, type OrgType } from "@daveup/shared";

/** "What kind of organization?": the type sets the default words. */
export function OrgTypePicker({ value, onChange }: { value: OrgType; onChange: (t: OrgType) => void }) {
  return (
    <fieldset className="mb-4">
      <legend className="mb-3 text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">What kind of organization?</legend>
      <div className="space-y-3">
        {ORG_TYPES.map((t) => {
          const info = ORG_TYPE_INFO[t];
          const w = info.words;
          const on = value === t;
          return (
            <label
              key={t}
              className={`flex cursor-pointer items-center gap-4 rounded-card border-2 px-4 py-4 transition-colors ${on ? "border-brand bg-brand-soft" : "border-surface-line bg-card hover:border-ink-faint"}`}
            >
              <input type="radio" name="orgType" value={t} checked={on} onChange={() => onChange(t)} className="sr-only" />
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-brand" : "border-surface-line"}`} aria-hidden>
                {on && <span className="h-3.5 w-3.5 rounded-full bg-brand" />}
              </span>
              <span className="min-w-0">
                <span className="block text-[17px] font-bold text-ink">{info.title}</span>
                <span className="block text-[15px] text-ink-muted">{[w.leader, w.discipler, w.disciple, w.department, w.cell].join(", ").toLowerCase().replace(/^./, (c) => c.toUpperCase())}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
