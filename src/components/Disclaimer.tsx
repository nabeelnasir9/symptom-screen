// The persistent, non-negotiable disclaimer footer (BUILD-SPEC Section 0).
import { IconShield } from "./Icons";

export const DISCLAIMER_TEXT =
  "This tool provides educational screening based on self-reported symptoms. It is not a medical diagnosis. Please consult a licensed physician and get lab-confirmed testing.";

export function DisclaimerFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--line)] bg-[var(--surface)]">
      <div className="mx-auto max-w-5xl px-5 py-6">
        <div className="flex items-start gap-3 text-[var(--ink-soft)]">
          <IconShield className="mt-0.5 shrink-0 text-[var(--brand)]" width={18} height={18} />
          <p className="text-[0.82rem] leading-relaxed">{DISCLAIMER_TEXT}</p>
        </div>
      </div>
    </footer>
  );
}

/** Compact inline version for embedding inside cards/sections. */
export function DisclaimerBanner() {
  return (
    <div className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-3 text-[0.8rem] leading-relaxed text-[var(--ink-soft)]">
      <IconShield className="mt-0.5 shrink-0 text-[var(--brand)]" width={16} height={16} />
      <span>{DISCLAIMER_TEXT}</span>
    </div>
  );
}
