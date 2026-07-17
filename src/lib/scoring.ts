// lib/scoring.ts
// Deterministic, explainable rules engine. Pure function — callable server-side (/api/screen)
// or directly client-side. No I/O, no DB, no side effects.

import {
  GLOBAL_MAX_PCT,
  KB_VERSION,
  KNOWLEDGE_BASE,
  MIN_SCORE_PCT,
  ORGAN_FLAG_MAX_PCT,
  labelForSignal,
} from "./knowledge-base";
import type {
  Category,
  EncodedReport,
  MatchedSignal,
  ScoredResult,
  UserSubmission,
} from "./types";

/** BMI thresholds used to derive the weight-status demographic signals. */
export const BMI_OBESE = 30; // obesity-range, associated with vitamin D deficiency + PCOS risk
export const BMI_OVERWEIGHT = 25; // overweight
export const BMI_LOW = 18.5; // underweight

/** The three mutually-exclusive weight-status signal keys. */
const WEIGHT_STATUS_KEYS = ["bmi_low", "bmi_overweight", "bmi_high"] as const;

export function computeBmi(height_cm: number, weight_kg: number): number | null {
  if (!height_cm || !weight_kg || height_cm <= 0 || weight_kg <= 0) return null;
  const m = height_cm / 100;
  return weight_kg / (m * m);
}

/** Which weight-status signal a measured BMI maps to, or null if in the normal range. */
export function bmiStatus(bmi: number | null): (typeof WEIGHT_STATUS_KEYS)[number] | null {
  if (bmi === null) return null;
  if (bmi >= BMI_OBESE) return "bmi_high";
  if (bmi >= BMI_OVERWEIGHT) return "bmi_overweight";
  if (bmi < BMI_LOW) return "bmi_low";
  return null;
}

/**
 * Flatten a submission into the set of signal keys the engine matches against.
 * Symptoms + conditions are taken verbatim; demographics are derived from profile fields.
 */
export function buildSignalSet(sub: UserSubmission): Set<string> {
  const keys = new Set<string>();

  // Symptoms may include self-reported weight-status keys (bmi_low/overweight/high) — those
  // are reconciled against measured BMI just below, so drop them here first.
  for (const s of sub.symptoms) {
    if (!WEIGHT_STATUS_KEYS.includes(s as (typeof WEIGHT_STATUS_KEYS)[number])) {
      keys.add(s);
    }
  }
  for (const c of sub.conditions) keys.add(c);

  // Derived demographics
  if (sub.age >= 60) keys.add("age_over_60");

  // Weight status: measured BMI is authoritative. If we can't compute BMI (missing height/
  // weight) fall back to whatever the user self-reported.
  const bmi = computeBmi(sub.height_cm, sub.weight_kg);
  const measured = bmiStatus(bmi);
  if (measured) {
    keys.add(measured);
  } else if (bmi === null) {
    for (const k of WEIGHT_STATUS_KEYS) {
      if (sub.symptoms.includes(k)) keys.add(k);
    }
  }

  if (sub.low_sun_exposure) keys.add("low_sun_exposure");

  // Heavy menstrual periods only meaningful for female submissions.
  if (sub.heavy_menstrual_periods && sub.sex === "female") {
    keys.add("heavy_menstrual_periods");
  }

  return keys;
}

/**
 * Score one submission across the whole knowledge base.
 * Returns results grouped-ready (still a flat list; caller groups by category), sorted
 * desc by score within category, filtered to >= MIN_SCORE_PCT.
 */
/**
 * How many of an entry's strongest signals form the scoring denominator. We deliberately do NOT
 * divide by every possible signal: a well-characterised deficiency like magnesium has a long
 * symptom list, and dividing by all of it means even a person with its 2–3 cardinal symptoms
 * scores low. Instead the denominator is the sum of the entry's N heaviest signals — "how strong
 * a match looks if the most telling signs are present". This keeps big and small entries on a
 * comparable scale so ranking reflects fit, not list length.
 */
export const SCORING_TOP_N = 6;

/** Sum of the N largest signal weights in an entry — the effective denominator for its score. */
export function effectiveDenominator(
  signals: { weight: number }[],
  topN: number = SCORING_TOP_N,
): number {
  const sorted = [...signals].map((s) => s.weight).sort((a, b) => b - a);
  const sum = sorted.slice(0, topN).reduce((acc, w) => acc + w, 0);
  return sum || 1; // guard against divide-by-zero on an empty signal list
}

export function scoreSubmission(sub: UserSubmission): ScoredResult[] {
  const present = buildSignalSet(sub);
  const results: ScoredResult[] = [];

  for (const entry of KNOWLEDGE_BASE) {
    // Sex-gated targets (e.g. low-T → male, menopause/PCOS → female) never surface for the
    // other sex, even if some shared symptoms match.
    if (entry.sex && entry.sex !== sub.sex) continue;

    let matchedWeight = 0;
    const matched: MatchedSignal[] = [];

    for (const signal of entry.signals) {
      if (present.has(signal.key)) {
        matchedWeight += signal.weight;
        matched.push({
          key: signal.key,
          label: labelForSignal(signal.type, signal.key),
          type: signal.type,
          onset: signal.onset,
          weight: signal.weight,
        });
      }
    }

    if (matchedWeight === 0) continue;

    // Prevalence damping: a rare deficiency with a short signal list shouldn't outrank a common
    // one just because a couple of its non-specific symptoms matched. Defaults to 1 (no damping).
    const prevalence = entry.prevalence ?? 1;
    // Denominator is the entry's strongest-N signals (see effectiveDenominator), not its full
    // list — so having a deficiency's few cardinal symptoms yields a strong score even when the
    // entry also carries many secondary signals. matchedWeight can exceed this (a user may match
    // more than N signals), so clamp the ratio to 1 before scaling.
    const denom = effectiveDenominator(entry.signals);
    const ratio = Math.min(matchedWeight / denom, 1);
    const raw = ratio * 100 * prevalence;

    // Presentation caps: global 95%, organ flags additionally capped lower.
    const cap =
      entry.category === "organ_flag" ? ORGAN_FLAG_MAX_PCT : GLOBAL_MAX_PCT;
    const pct = Math.round(Math.min(raw, cap));

    if (pct < MIN_SCORE_PCT) continue;

    results.push({
      target: entry.target,
      display_name: entry.display_name,
      category: entry.category,
      match_score_pct: pct,
      matched_signals: matched,
      confirming_lab_test: entry.confirming_lab_test,
      normal_range: entry.normal_range,
      low_condition_name: entry.low_condition_name,
      high_condition_name: entry.high_condition_name,
      food_sources: entry.food_sources,
      note: entry.note,
    });
  }

  // Sort desc by score; ties broken by number of matched signals for stability.
  results.sort((a, b) => {
    if (b.match_score_pct !== a.match_score_pct)
      return b.match_score_pct - a.match_score_pct;
    return b.matched_signals.length - a.matched_signals.length;
  });

  return results;
}

/** Convenience: build the full report payload that gets encoded into the URL. */
export function buildReport(sub: UserSubmission): EncodedReport {
  return {
    input_snapshot: sub,
    results: scoreSubmission(sub),
    kb_version: KB_VERSION,
  };
}

/**
 * Human likelihood band for a match %. The raw % is a fraction of every possible signal
 * for that target, so even a textbook-strong case rarely exceeds ~50%. These bands
 * translate that into language a coach and client can read at a glance without implying
 * false certainty. Tuned to the engine's real output range, not a naive 0–100 scale.
 */
export type Likelihood = "high" | "moderate" | "low";

export function likelihoodBand(pct: number): Likelihood {
  if (pct >= 40) return "high";
  if (pct >= 22) return "moderate";
  return "low";
}

export const LIKELIHOOD_LABEL: Record<Likelihood, string> = {
  high: "High likelihood",
  moderate: "Moderate likelihood",
  low: "Low likelihood",
};

export const CATEGORY_ORDER: Category[] = ["nutrient", "hormone", "organ_flag"];

/** Group results into category sections, preserving within-category sort order. */
export function groupByCategory(
  results: ScoredResult[],
): Record<Category, ScoredResult[]> {
  const groups: Record<Category, ScoredResult[]> = {
    nutrient: [],
    hormone: [],
    organ_flag: [],
  };
  for (const r of results) groups[r.category].push(r);
  return groups;
}

/** Split matched symptom signals into early vs late for urgency framing on the card. */
export function splitByOnset(matched: MatchedSignal[]): {
  early: MatchedSignal[];
  late: MatchedSignal[];
  other: MatchedSignal[];
} {
  const early: MatchedSignal[] = [];
  const late: MatchedSignal[] = [];
  const other: MatchedSignal[] = [];
  for (const m of matched) {
    if (m.type !== "symptom") other.push(m);
    else if (m.onset === "early") early.push(m);
    else if (m.onset === "late") late.push(m);
    else other.push(m);
  }
  return { early, late, other };
}
