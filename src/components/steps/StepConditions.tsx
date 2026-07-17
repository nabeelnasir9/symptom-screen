"use client";

import { useMemo, useState } from "react";
import { CONDITION_TAXONOMY, MEDICATION_KEYS } from "@/lib/knowledge-base";
import type { ConditionDef, Sex } from "@/lib/types";
import { IconCheck, IconSearch } from "@/components/Icons";

export function StepConditions({
  sex,
  selected,
  onToggle,
}: {
  sex: Sex;
  selected: Set<string>;
  onToggle: (key: string) => void;
}) {
  const [query, setQuery] = useState("");

  // Females see female-specific + general; males see male-specific + general.
  const sexScoped = useMemo(
    () =>
      CONDITION_TAXONOMY.filter(
        (c) => c.scope === "general" || c.scope === sex,
      ),
    [sex],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sexScoped;
    return sexScoped.filter((c) => {
      const hay = [c.label, ...(c.synonyms ?? [])].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [query, sexScoped]);

  const sexLabel = sex === "female" ? "Women's health" : "Men's health";
  const groups: { title: string; items: ConditionDef[] }[] = [
    { title: sexLabel, items: filtered.filter((c) => c.scope === sex) },
    {
      title: "General",
      items: filtered.filter(
        (c) => c.scope === "general" && !MEDICATION_KEYS.has(c.key),
      ),
    },
    {
      title: "Medications & procedures",
      items: filtered.filter((c) => MEDICATION_KEYS.has(c.key)),
    },
  ];

  const Option = ({ c }: { c: ConditionDef }) => {
    const isOn = selected.has(c.key);
    return (
      <button
        type="button"
        className="option"
        data-selected={isOn}
        aria-pressed={isOn}
        onClick={() => onToggle(c.key)}
      >
        <span className="checkbox-box">
          {isOn && <IconCheck width={13} height={13} />}
        </span>
        <span>{c.label}</span>
      </button>
    );
  };

  return (
    <div className="rise space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink)]">
          Any known conditions?
        </h2>
        <p className="mt-1.5 text-[var(--ink-soft)]">
          Select anything you&apos;ve already been diagnosed with or that applies to you.
          Skip freely — this step is optional.
        </p>
      </div>

      <div className="search-wrap">
        <IconSearch width={18} height={18} />
        <input
          className="input input-search"
          placeholder="Search conditions…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search conditions"
        />
      </div>

      {selected.size > 0 && (
        <div className="chip w-fit">
          <IconCheck width={14} height={14} className="text-[var(--accent)]" />
          {selected.size} selected
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-[var(--ink-faint)]">
          No conditions match &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <div className="space-y-6">
          {groups.map((g) =>
            g.items.length === 0 ? null : (
              <div key={g.title}>
                <p className="mb-2.5 text-[0.72rem] font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
                  {g.title}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {g.items.map((c) => (
                    <Option key={c.key} c={c} />
                  ))}
                </div>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}
