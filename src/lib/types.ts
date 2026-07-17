// Shared domain types for the screening engine.
// Nothing here is persisted — submissions live only in browser state / request bodies,
// and reports live compressed inside the results URL.

export type Category = "nutrient" | "hormone" | "organ_flag";

export type SignalType = "symptom" | "condition" | "demographic";

export type Onset = "early" | "late";

export type Sex = "female" | "male";

export interface Signal {
  type: SignalType;
  key: string;
  weight: number;
  /** Only meaningful for symptom signals — drives early/late urgency framing. */
  onset?: Onset;
}

export interface NormalRange {
  low: number;
  high: number;
  unit: string;
}

export interface KnowledgeBaseEntry {
  target: string;
  category: Category;
  display_name: string;
  normal_range: NormalRange | null;
  low_condition_name: string | null;
  high_condition_name: string | null;
  confirming_lab_test: string;
  signals: Signal[];
  max_possible_score: number;
  /** null for hormone/organ_flag entries — card shows a "consult a specialist" note instead. */
  food_sources: string[] | null;
  /**
   * If set, this result only renders for that sex (e.g. low-T → male, menopause/PCOS → female).
   * Undefined means it applies to everyone.
   */
  sex?: Sex;
  /**
   * How common this deficiency is in the general population, 0–1 (default 1). Multiplied into the
   * final match score so that a rare deficiency with few possible signals (e.g. B5, which has a
   * small max_possible_score) can't outrank a common one just because a couple of non-specific
   * symptoms happen to match its short list. Common deficiencies (iron, D, B12) = 1.0; rare ones
   * are damped. Undefined is treated as 1.0.
   */
  prevalence?: number;
  note?: string;
}

export interface SymptomDef {
  key: string;
  label: string;
  /** Colloquial / regional synonyms so the picker search is forgiving. */
  synonyms?: string[];
  /** If set, this symptom only shows in the picker for that sex. */
  sex?: Sex;
}

/** Which sexes a condition is offered to on the picker. */
export type ConditionScope = "female" | "male" | "general";

export interface ConditionDef {
  key: string;
  label: string;
  synonyms?: string[];
  scope: ConditionScope;
}

/** Raw user input. Never persisted. */
export interface UserSubmission {
  height_cm: number;
  weight_kg: number;
  age: number;
  sex: Sex;
  low_sun_exposure: boolean;
  heavy_menstrual_periods: boolean;
  conditions: string[];
  symptoms: string[];
}

/** A signal that matched, kept for early/late urgency framing on the card. */
export interface MatchedSignal {
  key: string;
  label: string;
  type: SignalType;
  onset?: Onset;
  weight: number;
}

export interface ScoredResult {
  target: string;
  display_name: string;
  category: Category;
  match_score_pct: number;
  matched_signals: MatchedSignal[];
  confirming_lab_test: string;
  normal_range: NormalRange | null;
  low_condition_name: string | null;
  high_condition_name: string | null;
  food_sources: string[] | null;
  note?: string;
}

/** The full payload that gets compressed into the results URL. */
export interface EncodedReport {
  input_snapshot: UserSubmission;
  results: ScoredResult[];
  kb_version: number;
}
