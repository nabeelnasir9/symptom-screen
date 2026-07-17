"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { decodeReport } from "@/lib/encoding";
import { CATEGORY_ORDER, groupByCategory, likelihoodBand } from "@/lib/scoring";
import { KB_VERSION } from "@/lib/knowledge-base";
import type { Category, ScoredResult } from "@/lib/types";
import { ResultCard } from "./ResultCard";
import { ResultsActions } from "./ResultsActions";
import { DisclaimerBanner } from "./Disclaimer";
import { IconArrowRight, IconInfo, IconShield } from "./Icons";

const SECTION: Record<
  Category,
  { title: string; blurb: string; accent: string }
> = {
  nutrient: {
    title: "Nutrient Deficiencies",
    blurb: "Ranked by how closely your symptoms match each pattern.",
    accent: "var(--accent)",
  },
  hormone: {
    title: "Hormone-Linked Patterns",
    blurb: "Symptom clusters worth discussing with an endocrinologist or gynecologist.",
    accent: "var(--sage)",
  },
  organ_flag: {
    title: "Organ-Function Flags",
    blurb: "Advisory “get this checked” signals — not deficiency matches.",
    accent: "var(--advisory)",
  },
};

/**
 * One category section. High/moderate matches render open; low-likelihood ones (and, for
 * nutrients, anything past the first handful) collapse behind a toggle so a strong case
 * isn't buried under a long tail of weak candidates. Ranks stay 1-based across the whole
 * list so a hidden card still reads "#7".
 */
function ResultSection({
  cat,
  list,
  meta,
}: {
  cat: Category;
  list: ScoredResult[];
  meta: { title: string; blurb: string; accent: string };
}) {
  const [showAll, setShowAll] = useState(false);

  // Organ flags are advisory and few — never collapse them.
  const splitIndex =
    cat === "organ_flag"
      ? list.length
      : list.findIndex((r) => likelihoodBand(r.match_score_pct) === "low");
  const cut = splitIndex === -1 ? list.length : splitIndex;

  const primary = list.slice(0, cut);
  const hidden = list.slice(cut);
  const visible = showAll ? list : primary;

  return (
    <section aria-labelledby={`sec-${cat}`}>
      <div className="mb-4 flex items-baseline gap-3">
        <span
          className="h-5 w-1.5 rounded-full"
          style={{ background: meta.accent }}
        />
        <div>
          <h2
            id={`sec-${cat}`}
            className="font-display text-xl font-semibold tracking-tight text-[var(--ink)]"
          >
            {meta.title}
          </h2>
          <p className="text-[0.85rem] text-[var(--ink-soft)]">{meta.blurb}</p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {visible.map((r, i) => (
          <ResultCard key={r.target} r={r} rank={i + 1} />
        ))}
      </div>
      {hidden.length > 0 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-2 text-[0.85rem] font-medium text-[var(--ink-soft)] transition hover:text-[var(--ink)]"
          aria-expanded={showAll}
        >
          {showAll
            ? "Hide low-likelihood matches"
            : `Show ${hidden.length} more low-likelihood match${hidden.length === 1 ? "" : "es"}`}
        </button>
      )}
    </section>
  );
}

function EmptyState() {
  return (
    <div className="card p-8 text-center">
      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[var(--brand-tint)] text-[var(--brand)]">
        <IconInfo width={28} height={28} />
      </div>
      <h2 className="text-xl font-bold text-[var(--ink)]">
        No strong matches came up
      </h2>
      <p className="mx-auto mt-2 max-w-md text-[var(--ink-soft)]">
        We didn&apos;t have enough to point at a specific pattern. Adding a few more
        symptoms — even mild or occasional ones — usually surfaces the most likely
        candidates. This is <strong>not</strong> a clean bill of health; if you feel
        unwell, please still see a physician.
      </p>
      <Link href="/screen" className="btn btn-primary mt-6">
        Refine my symptoms
        <IconArrowRight width={18} height={18} />
      </Link>
    </div>
  );
}

function InvalidState() {
  return (
    <div className="card p-8 text-center">
      <h2 className="text-xl font-bold text-[var(--ink)]">
        This results link looks broken
      </h2>
      <p className="mx-auto mt-2 max-w-md text-[var(--ink-soft)]">
        We couldn&apos;t read the report data from this URL. It may have been truncated
        or altered. Please run a fresh screening.
      </p>
      <Link href="/screen" className="btn btn-primary mt-6">
        Start screening
        <IconArrowRight width={18} height={18} />
      </Link>
    </div>
  );
}

export function ResultsView() {
  const params = useSearchParams();
  const encoded = params.get("d") ?? "";
  const report = useMemo(() => (encoded ? decodeReport(encoded) : null), [encoded]);

  if (!report) {
    return (
      <div className="mx-auto w-full max-w-4xl px-5 py-12">
        <InvalidState />
      </div>
    );
  }

  const groups = groupByCategory(report.results);
  const total = report.results.length;
  const isStale = report.kb_version !== KB_VERSION;

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-8 sm:py-12">
      {/* Header */}
      <header className="rise">
        <span className="chip mb-3 w-fit">
          <IconShield width={14} height={14} className="text-[var(--brand)]" />
          Screening result · not a diagnosis
        </span>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          Your symptom shortlist
        </h1>
        <p className="mt-2 max-w-2xl text-[var(--ink-soft)]">
          {total > 0 ? (
            <>
              Here are the {total} issue{total === 1 ? "" : "s"} most associated with
              what you told us, ranked by match. Each names the exact test to confirm it —
              take this to your doctor.
            </>
          ) : (
            <>We screened your input against every pattern in our knowledge base.</>
          )}
        </p>
      </header>

      {/* Actions */}
      <div className="mt-6">
        <ResultsActions encoded={encoded} />
      </div>

      {isStale && (
        <div className="mt-6 flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[var(--amber-line)] bg-[var(--amber-tint)] px-4 py-3 text-[0.82rem] text-[var(--ink-soft)]">
          <IconInfo width={16} height={16} className="mt-0.5 shrink-0 text-[var(--amber)]" />
          <span>
            This report was generated with an earlier version of our knowledge base
            (v{report.kb_version}). It is shown exactly as originally calculated.
          </span>
        </div>
      )}

      {/* Sections */}
      <div className="mt-8 space-y-10">
        {total === 0 ? (
          <EmptyState />
        ) : (
          CATEGORY_ORDER.map((cat) => {
            const list = groups[cat];
            if (list.length === 0) return null;
            return (
              <ResultSection key={cat} cat={cat} list={list} meta={SECTION[cat]} />
            );
          })
        )}
      </div>

      <div className="mt-10">
        <DisclaimerBanner />
      </div>
    </div>
  );
}
