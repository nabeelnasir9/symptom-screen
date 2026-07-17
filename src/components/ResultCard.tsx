"use client";

import { splitByOnset, likelihoodBand, LIKELIHOOD_LABEL } from "@/lib/scoring";
import type { Category, ScoredResult } from "@/lib/types";
import { IconFlask, IconInfo, IconLeaf } from "./Icons";

/** Visual tone for each likelihood band. */
const LIKELIHOOD_TONE: Record<
  ReturnType<typeof likelihoodBand>,
  { bg: string; fg: string; line: string }
> = {
  high: { bg: "var(--accent-tint)", fg: "var(--accent)", line: "var(--accent)" },
  moderate: {
    bg: "var(--amber-tint)",
    fg: "var(--amber)",
    line: "var(--amber-line)",
  },
  low: {
    bg: "var(--surface-muted)",
    fg: "var(--ink-soft)",
    line: "var(--line)",
  },
};

const THEME: Record<Category, { accent: string; soft: string }> = {
  nutrient: {
    accent: "var(--accent)",
    soft: "var(--accent-tint)",
  },
  hormone: {
    accent: "var(--sage)",
    soft: "var(--sage-tint)",
  },
  organ_flag: {
    accent: "var(--advisory)",
    soft: "var(--advisory-tint)",
  },
};

/** SVG donut showing the match %. */
function ScoreRing({ pct, color }: { pct: number; color: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  return (
    <div className="relative grid h-16 w-16 shrink-0 place-items-center">
      <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--line)" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
        />
      </svg>
      <span
        className="absolute text-sm font-bold tracking-tight"
        style={{ color }}
      >
        {pct}%
      </span>
    </div>
  );
}

function SignalPills({
  items,
  tone,
}: {
  items: { key: string; label: string }[];
  tone: "early" | "late" | "neutral";
}) {
  const cls =
    tone === "late"
      ? "border-[var(--amber-line)] bg-[var(--amber-tint)] text-[var(--amber)]"
      : tone === "early"
        ? "border-[var(--line)] bg-[var(--surface-muted)] text-[var(--ink-soft)]"
        : "border-[var(--line)] bg-[var(--surface-muted)] text-[var(--ink-soft)]";
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((s) => (
        <span
          key={s.key}
          className={`rounded-full border px-2.5 py-1 text-[0.78rem] font-medium ${cls}`}
        >
          {s.label}
        </span>
      ))}
    </div>
  );
}

export function ResultCard({ r, rank }: { r: ScoredResult; rank?: number }) {
  const theme = THEME[r.category];
  const { early, late } = splitByOnset(r.matched_signals);
  const riskFactors = r.matched_signals.filter(
    (m) => m.type === "condition" || m.type === "demographic",
  );
  // Organ flags are advisory, not ranked deficiency matches — no likelihood band on them.
  const band = r.category === "organ_flag" ? null : likelihoodBand(r.match_score_pct);
  const tone = band ? LIKELIHOOD_TONE[band] : null;

  return (
    <article
      className="card overflow-hidden"
      style={{ borderColor: r.category === "organ_flag" ? "var(--amber-line)" : undefined }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-4 border-b border-[var(--line)] p-5"
        style={{ background: theme.soft }}
      >
        <ScoreRing pct={r.match_score_pct} color={theme.accent} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {rank != null && r.category !== "organ_flag" && (
              <span
                className="rounded-full bg-[var(--ink)] px-2 py-0.5 text-[0.7rem] font-bold text-[var(--surface)]"
                title={`Ranked #${rank} in this section`}
              >
                #{rank}
              </span>
            )}
            <h3 className="text-lg font-semibold leading-tight text-[var(--ink)]">
              {r.display_name}
            </h3>
          </div>
          {band && tone ? (
            <span
              className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.76rem] font-semibold"
              style={{ background: tone.bg, color: tone.fg, borderColor: tone.line }}
            >
              {LIKELIHOOD_LABEL[band]}
              <span className="opacity-60">· {r.match_score_pct}% match</span>
            </span>
          ) : (
            <p className="mt-0.5 text-[0.82rem] text-[var(--ink-soft)]">
              {r.match_score_pct}% symptom match · advisory flag
            </p>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="space-y-4 p-5">
        {late.length > 0 && (
          <div>
            <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-wide text-[var(--amber)]">
              Late / severe signs matched
            </p>
            <SignalPills items={late} tone="late" />
          </div>
        )}
        {early.length > 0 && (
          <div>
            <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
              Early signs matched
            </p>
            <SignalPills items={early} tone="early" />
          </div>
        )}
        {riskFactors.length > 0 && (
          <div>
            <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
              Risk factors matched
            </p>
            <SignalPills items={riskFactors} tone="neutral" />
          </div>
        )}

        {/* Normal range */}
        {r.normal_range && (
          <div className="rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--surface-muted)] px-3.5 py-3">
            <div className="flex items-start gap-2 text-[0.85rem] text-[var(--ink-soft)]">
              <IconInfo width={16} height={16} className="mt-0.5 shrink-0 text-[var(--ink-faint)]" />
              <span>
                Normal range:{" "}
                <strong className="text-[var(--ink)]">
                  {r.normal_range.low}–{r.normal_range.high} {r.normal_range.unit}
                </strong>
                {r.low_condition_name &&
                  !r.low_condition_name.startsWith("N/A") && (
                    <> · Low is called <em>{r.low_condition_name}</em></>
                  )}
              </span>
            </div>
          </div>
        )}

        {/* Lab test */}
        <div className="flex items-start gap-2.5">
          <span
            className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg"
            style={{ background: theme.soft, color: theme.accent }}
          >
            <IconFlask width={17} height={17} />
          </span>
          <div>
            <p className="text-[0.72rem] font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
              Confirm with
            </p>
            <p className="text-[0.92rem] font-medium text-[var(--ink)]">
              {r.confirming_lab_test}
            </p>
          </div>
        </div>

        {/* Constructive close: food sources OR specialist note */}
        {r.food_sources ? (
          <div className="flex items-start gap-2.5 border-t border-[var(--line)] pt-4">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--teal-tint)] text-[var(--teal)]">
              <IconLeaf width={17} height={17} />
            </span>
            <div>
              <p className="text-[0.72rem] font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
                Food sources
              </p>
              <p className="text-[0.92rem] text-[var(--ink-soft)]">
                {r.food_sources.join(" · ")}
              </p>
            </div>
          </div>
        ) : r.note ? (
          <div className="flex items-start gap-2.5 border-t border-[var(--line)] pt-4">
            <span
              className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg"
              style={{ background: theme.soft, color: theme.accent }}
            >
              <IconInfo width={17} height={17} />
            </span>
            <div>
              <p className="text-[0.72rem] font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
                Next step
              </p>
              <p className="text-[0.92rem] text-[var(--ink-soft)]">{r.note}</p>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}
