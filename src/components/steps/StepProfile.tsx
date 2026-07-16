"use client";

import { computeBmi } from "@/lib/scoring";
import type { Sex } from "@/lib/types";

export interface ProfileState {
  height_cm: string;
  weight_kg: string;
  age: string;
  sex: Sex | "";
  low_sun_exposure: boolean;
  heavy_menstrual_periods: boolean;
}

export function isProfileValid(p: ProfileState): boolean {
  const h = Number(p.height_cm);
  const w = Number(p.weight_kg);
  const a = Number(p.age);
  return (
    p.sex !== "" &&
    h >= 50 &&
    h <= 250 &&
    w >= 20 &&
    w <= 400 &&
    a >= 1 &&
    a <= 120
  );
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="option"
      data-selected={checked}
    >
      <span className="flex-1">
        <span className="block font-medium text-[var(--ink)]">{label}</span>
        <span className="mt-0.5 block text-[0.8rem] text-[var(--ink-soft)]">
          {hint}
        </span>
      </span>
      <span
        className={[
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "bg-[var(--brand)]" : "bg-[var(--line-strong)]",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
            checked ? "left-[1.4rem]" : "left-0.5",
          ].join(" ")}
        />
      </span>
    </button>
  );
}

export function StepProfile({
  value,
  onChange,
}: {
  value: ProfileState;
  onChange: (patch: Partial<ProfileState>) => void;
}) {
  const bmi = computeBmi(Number(value.height_cm), Number(value.weight_kg));

  return (
    <div className="rise space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink)]">
          A little about you
        </h2>
        <p className="mt-1.5 text-[var(--ink-soft)]">
          These help us compute BMI and apply sex- and age-specific screening. Nothing
          is stored.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="age" className="field-label">Age</label>
          <input
            id="age"
            inputMode="numeric"
            className="input"
            placeholder="e.g. 29"
            value={value.age}
            onChange={(e) => onChange({ age: e.target.value.replace(/[^0-9]/g, "") })}
          />
        </div>
        <div>
          <label htmlFor="height" className="field-label">Height (cm)</label>
          <input
            id="height"
            inputMode="numeric"
            className="input"
            placeholder="e.g. 170"
            value={value.height_cm}
            onChange={(e) => onChange({ height_cm: e.target.value.replace(/[^0-9.]/g, "") })}
          />
        </div>
        <div>
          <label htmlFor="weight" className="field-label">Weight (kg)</label>
          <input
            id="weight"
            inputMode="numeric"
            className="input"
            placeholder="e.g. 65"
            value={value.weight_kg}
            onChange={(e) => onChange({ weight_kg: e.target.value.replace(/[^0-9.]/g, "") })}
          />
        </div>
      </div>

      {bmi !== null && (
        <div className="chip w-fit">
          BMI ≈ {bmi.toFixed(1)}
          <span className="text-[var(--ink-faint)]">
            {bmi >= 30
              ? "· obese range"
              : bmi >= 25
                ? "· overweight range"
                : bmi < 18.5
                  ? "· underweight range"
                  : "· healthy range"}
          </span>
        </div>
      )}

      <div>
        <span className="field-label">Sex</span>
        <div className="grid grid-cols-2 gap-3">
          {(["female", "male"] as Sex[]).map((s) => (
            <button
              key={s}
              type="button"
              className="option justify-center capitalize"
              data-selected={value.sex === s}
              onClick={() => onChange({ sex: s })}
            >
              {s}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[0.8rem] text-[var(--ink-soft)]">
          Used only to apply sex-specific screening (e.g. PCOS, menstrual iron loss).
        </p>
      </div>

      <div className="space-y-3">
        <span className="field-label">Two quick lifestyle questions</span>
        <Toggle
          label="Low sun exposure"
          hint="Mostly indoors, cover up outside, or live somewhere with little sun."
          checked={value.low_sun_exposure}
          onChange={(v) => onChange({ low_sun_exposure: v })}
        />
        {value.sex === "female" && (
          <Toggle
            label="Heavy menstrual periods"
            hint="Consistently heavy or prolonged bleeding each cycle."
            checked={value.heavy_menstrual_periods}
            onChange={(v) => onChange({ heavy_menstrual_periods: v })}
          />
        )}
      </div>
    </div>
  );
}
