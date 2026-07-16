"use client";

import { useMemo, useState } from "react";
import {
  SYMPTOM_CATEGORIES,
  SYMPTOM_TAXONOMY,
  type SymptomCategory,
} from "@/lib/knowledge-base";
import type { Sex, SymptomDef } from "@/lib/types";
import { IconCheck, IconSearch } from "@/components/Icons";

/** Symptoms visible for a given sex (a symptom with `sex` set only shows for that sex). */
function visibleFor(cat: SymptomCategory, sex: Sex): SymptomDef[] {
  return SYMPTOM_TAXONOMY[cat].filter((s) => !s.sex || s.sex === sex);
}

/** Count how many selected symptoms fall in a given category (for tab badges). */
function countInCategory(
  cat: SymptomCategory,
  selected: Set<string>,
  sex: Sex,
): number {
  return visibleFor(cat, sex).reduce(
    (n, s) => (selected.has(s.key) ? n + 1 : n),
    0,
  );
}

export function StepSymptoms({
  sex,
  selected,
  onToggle,
}: {
  sex: Sex;
  selected: Set<string>;
  onToggle: (key: string) => void;
}) {
  const [active, setActive] = useState<SymptomCategory>("Behavior");
  const [query, setQuery] = useState("");

  // When searching, we flatten across ALL categories (synonym-aware, sex-filtered).
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const out: { cat: SymptomCategory; s: SymptomDef }[] = [];
    for (const cat of SYMPTOM_CATEGORIES) {
      for (const s of visibleFor(cat, sex)) {
        const hay = [s.label, ...(s.synonyms ?? [])].join(" ").toLowerCase();
        if (hay.includes(q)) out.push({ cat, s });
      }
    }
    return out;
  }, [query, sex]);

  const activeList = visibleFor(active, sex);

  const OptionButton = ({ s, cat }: { s: SymptomDef; cat?: SymptomCategory }) => {
    const isOn = selected.has(s.key);
    return (
      <button
        type="button"
        className="option"
        data-selected={isOn}
        aria-pressed={isOn}
        onClick={() => onToggle(s.key)}
      >
        <span className="checkbox-box">
          {isOn && <IconCheck width={13} height={13} />}
        </span>
        <span className="flex-1">
          {s.label}
          {cat && (
            <span className="ml-2 text-[0.72rem] text-[var(--ink-faint)]">{cat}</span>
          )}
        </span>
      </button>
    );
  };

  return (
    <div className="rise space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink)]">
          What are you feeling?
        </h2>
        <p className="mt-1.5 text-[var(--ink-soft)]">
          Browse by body region, or search across everything. Pick anything that fits —
          more detail means a sharper shortlist.
        </p>
      </div>

      <div className="search-wrap">
        <IconSearch width={18} height={18} />
        <input
          className="input input-search"
          placeholder="Search symptoms (e.g. “tired”, “hands numb”)…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search symptoms"
        />
      </div>

      {selected.size > 0 && (
        <div className="chip w-fit">
          <IconCheck width={14} height={14} className="text-[var(--brand)]" />
          {selected.size} symptom{selected.size === 1 ? "" : "s"} selected
        </div>
      )}

      {searchResults ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {searchResults.map(({ s, cat }) => (
            <OptionButton key={s.key} s={s} cat={cat} />
          ))}
          {searchResults.length === 0 && (
            <p className="col-span-full py-6 text-center text-[var(--ink-faint)]">
              No symptoms match &ldquo;{query}&rdquo;.
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[190px_1fr]">
          {/* Category sidebar */}
          <div
            className="scroll-thin flex gap-2 overflow-x-auto pb-2 md:flex-col md:overflow-visible md:pb-0"
            role="tablist"
            aria-label="Symptom categories"
          >
            {SYMPTOM_CATEGORIES.map((cat) => {
              const n = countInCategory(cat, selected, sex);
              const isActive = cat === active;
              return (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => setActive(cat)}
                  className={[
                    "flex shrink-0 items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-3.5 py-2.5 text-left text-sm font-medium transition-colors md:shrink",
                    isActive
                      ? "border-[var(--brand)] bg-[var(--brand-tint)] text-[var(--brand)]"
                      : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink-soft)] hover:border-[var(--line-strong)]",
                  ].join(" ")}
                >
                  <span>{cat}</span>
                  {n > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1 text-[0.72rem] font-semibold text-white">
                      {n}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active category checkboxes */}
          <div
            role="tabpanel"
            className="scroll-thin max-h-[26rem] overflow-y-auto pr-1"
          >
            <div className="grid gap-2.5 sm:grid-cols-2">
              {activeList.map((s) => (
                <OptionButton key={s.key} s={s} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
