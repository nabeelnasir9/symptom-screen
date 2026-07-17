"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Stepper } from "@/components/Stepper";
import {
  StepProfile,
  isProfileValid,
  heightEntryToCm,
  type ProfileState,
} from "@/components/steps/StepProfile";
import { StepConditions } from "@/components/steps/StepConditions";
import { StepSymptoms } from "@/components/steps/StepSymptoms";
import { DisclaimerBanner } from "@/components/Disclaimer";
import { IconArrowLeft, IconArrowRight, IconSpark } from "@/components/Icons";
import { buildReport } from "@/lib/scoring";
import { encodeReport } from "@/lib/encoding";
import {
  CONDITION_TAXONOMY,
  SYMPTOM_TAXONOMY,
} from "@/lib/knowledge-base";
import type { Sex, UserSubmission } from "@/lib/types";

// Keys that are only valid for one sex — pruned from selections if the user switches sex.
const CONDITION_SEX: Record<string, Sex | undefined> = Object.fromEntries(
  CONDITION_TAXONOMY.filter((c) => c.scope !== "general").map((c) => [
    c.key,
    c.scope as Sex,
  ]),
);
const SYMPTOM_SEX: Record<string, Sex | undefined> = Object.fromEntries(
  Object.values(SYMPTOM_TAXONOMY)
    .flat()
    .filter((s) => s.sex)
    .map((s) => [s.key, s.sex]),
);

function pruneForSex(
  set: Set<string>,
  sexMap: Record<string, Sex | undefined>,
  sex: Sex,
): Set<string> {
  const next = new Set<string>();
  for (const key of set) {
    const only = sexMap[key];
    if (!only || only === sex) next.add(key);
  }
  return next;
}

const EMPTY_PROFILE: ProfileState = {
  height_cm: "",
  weight_kg: "",
  age: "",
  sex: "",
  low_sun_exposure: false,
  heavy_menstrual_periods: false,
};

export default function ScreenPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<ProfileState>(EMPTY_PROFILE);
  const [conditions, setConditions] = useState<Set<string>>(new Set());
  const [symptoms, setSymptoms] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);

  const patchProfile = useCallback(
    (patch: Partial<ProfileState>) => {
      setProfile((p) => {
        // Switching sex prunes now-irrelevant condition/symptom selections so they can't be
        // silently scored (e.g. keep "menopause" after switching to male).
        if (patch.sex && patch.sex !== p.sex) {
          const sex = patch.sex;
          setConditions((c) => pruneForSex(c, CONDITION_SEX, sex));
          setSymptoms((s) => pruneForSex(s, SYMPTOM_SEX, sex));
          if (sex === "male") patch = { ...patch, heavy_menstrual_periods: false };
        }
        return { ...p, ...patch };
      });
    },
    [],
  );

  const toggle = (set: Set<string>, setter: (s: Set<string>) => void) => (key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setter(next);
  };

  const canAdvance = useMemo(() => {
    if (step === 0) return isProfileValid(profile);
    if (step === 2) return symptoms.size > 0;
    return true; // conditions step is optional
  }, [step, profile, symptoms]);

  const submit = () => {
    setSubmitting(true);
    const submission: UserSubmission = {
      // Parse feet-style entries ("5.6") to cm in case the field wasn't blurred before submit.
      height_cm: heightEntryToCm(profile.height_cm) ?? Number(profile.height_cm),
      weight_kg: Number(profile.weight_kg),
      age: Number(profile.age),
      sex: profile.sex === "" ? "female" : profile.sex,
      low_sun_exposure: profile.low_sun_exposure,
      heavy_menstrual_periods:
        profile.sex === "female" ? profile.heavy_menstrual_periods : false,
      conditions: [...conditions],
      symptoms: [...symptoms],
    };
    // Scoring is a pure client-side function — no round-trip needed. The result lives in the URL.
    const report = buildReport(submission);
    const encoded = encodeReport(report);
    router.push(`/results?d=${encoded}`);
  };

  const next = () => {
    if (step < 2) setStep((s) => s + 1);
    else submit();
  };
  const back = () => setStep((s) => Math.max(0, s - 1));

  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-3xl flex-1 px-5 py-8 sm:py-12">
        <Stepper current={step} />

        <div className="card mt-8 p-6 sm:p-8">
          {step === 0 && <StepProfile value={profile} onChange={patchProfile} />}
          {step === 1 && (
            <StepConditions
              sex={profile.sex === "" ? "female" : profile.sex}
              selected={conditions}
              onToggle={toggle(conditions, setConditions)}
            />
          )}
          {step === 2 && (
            <StepSymptoms
              sex={profile.sex === "" ? "female" : profile.sex}
              selected={symptoms}
              onToggle={toggle(symptoms, setSymptoms)}
            />
          )}
        </div>

        {/* Nav */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={back}
            disabled={step === 0}
          >
            <IconArrowLeft width={18} height={18} />
            Back
          </button>

          <div className="flex items-center gap-3">
            {step === 2 && symptoms.size === 0 && (
              <span className="hidden text-sm text-[var(--ink-faint)] sm:inline">
                Pick at least one symptom
              </span>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={next}
              disabled={!canAdvance || submitting}
            >
              {step < 2 ? (
                <>
                  Continue
                  <IconArrowRight width={18} height={18} />
                </>
              ) : submitting ? (
                <>Calculating…</>
              ) : (
                <>
                  <IconSpark width={18} height={18} />
                  See my results
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-8">
          <DisclaimerBanner />
        </div>
      </div>
    </main>
  );
}
