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

/**
 * Interpret a raw height entry that might be in feet (how most people here think of height) and
 * return centimetres. People type it a few ways, all handled here:
 *   "5.5"  → 5 ft 5 in   (the digits after the dot are INCHES, the common local convention)
 *   "5.11" → 5 ft 11 in
 *   "5"    → 5 ft 0 in
 *   "5'6", "5 6", "5ft6" → 5 ft 6 in
 *   "168", "170" → already centimetres, returned unchanged
 * Anything ≥ 90 is treated as cm (a plausible person is 90–250 cm). Returns null if it can't parse
 * to a sane height, so the caller can leave the field alone.
 */
export function heightEntryToCm(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;

  // Already centimetres: a bare number 90 or above.
  const asNum = Number(s);
  if (!Number.isNaN(asNum) && asNum >= 90) return Math.round(asNum);

  // Feet + inches written with a separator: 5'6", 5 6, 5ft6, 5-6
  const sep = s.match(/^(\d)\s*(?:'|ft|feet|-|\s)\s*(\d{1,2})/i);
  if (sep) {
    const ft = Number(sep[1]);
    const inch = Number(sep[2]);
    if (ft >= 3 && ft <= 8 && inch >= 0 && inch < 12) return Math.round((ft * 12 + inch) * 2.54);
  }

  // Decimal-style feet where the fraction means inches: 5.5 = 5ft5in, 5.11 = 5ft11in, 6 = 6ft0in
  const dec = s.match(/^(\d)(?:\.(\d{1,2}))?$/);
  if (dec) {
    const ft = Number(dec[1]);
    const inch = dec[2] ? Number(dec[2]) : 0;
    if (ft >= 3 && ft <= 8 && inch >= 0 && inch < 12) return Math.round((ft * 12 + inch) * 2.54);
  }

  return null;
}

export function isProfileValid(p: ProfileState): boolean {
  // Accept either a cm value or an unconverted feet entry ("5.6") — parse before range-checking.
  const h = heightEntryToCm(p.height_cm) ?? Number(p.height_cm);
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
  // Use the parsed cm (so a "5.6"-style feet entry gives a correct BMI even before blur).
  const bmi = computeBmi(
    heightEntryToCm(value.height_cm) ?? Number(value.height_cm),
    Number(value.weight_kg),
  );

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
          <label htmlFor="height" className="field-label">Height (cm or ft)</label>
          <input
            id="height"
            inputMode="text"
            className="input"
            placeholder="170 cm or 5.6 ft"
            value={value.height_cm}
            // Allow digits plus the few feet separators while typing; convert to cm on blur.
            onChange={(e) => onChange({ height_cm: e.target.value.replace(/[^0-9.'ft\s-]/gi, "") })}
            onBlur={(e) => {
              const cm = heightEntryToCm(e.target.value);
              if (cm !== null) onChange({ height_cm: String(cm) });
            }}
          />
          {(() => {
            const cm = heightEntryToCm(value.height_cm);
            const looksLikeFeet = cm !== null && String(cm) !== value.height_cm.trim();
            return looksLikeFeet ? (
              <p className="mt-1 text-[0.78rem] text-[var(--brand)]">≈ {cm} cm</p>
            ) : null;
          })()}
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
