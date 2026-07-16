"use client";

import { IconCheck } from "./Icons";

const STEPS = ["Profile", "Conditions", "Symptoms"];

export function Stepper({ current }: { current: number }) {
  return (
    <ol
      className="mx-auto flex w-fit items-center justify-center"
      aria-label="Progress"
    >
      {STEPS.map((label, i) => {
        const state =
          i < current ? "done" : i === current ? "active" : "upcoming";
        return (
          <li key={label} className="flex items-center">
            <div className="flex items-center gap-2">
              <span
                aria-current={state === "active" ? "step" : undefined}
                className={[
                  "grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors",
                  state === "done"
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : state === "active"
                      ? "bg-[var(--accent-tint)] text-[var(--accent)] ring-2 ring-[var(--accent)]"
                      : "bg-[var(--surface-muted)] text-[var(--ink-faint)]",
                ].join(" ")}
              >
                {state === "done" ? <IconCheck width={16} height={16} /> : i + 1}
              </span>
              <span
                className={[
                  "hidden text-sm font-medium sm:inline",
                  state === "upcoming" ? "text-[var(--ink-faint)]" : "text-[var(--ink)]",
                ].join(" ")}
              >
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <span
                aria-hidden
                className={[
                  "mx-3 h-px w-8 shrink-0 transition-colors sm:w-12",
                  i < current ? "bg-[var(--accent)]" : "bg-[var(--line-strong)]",
                ].join(" ")}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
