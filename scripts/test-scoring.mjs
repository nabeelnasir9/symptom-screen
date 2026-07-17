// Standalone sanity test for the scoring engine + KB integrity.
// Run: node --experimental-strip-types scripts/test-scoring.mjs  (Node 22+)
import { KNOWLEDGE_BASE, computeMaxScore, SYMPTOM_TAXONOMY, CONDITION_TAXONOMY } from "../src/lib/knowledge-base.ts";
import { scoreSubmission, buildSignalSet, computeBmi, likelihoodBand, effectiveDenominator, SCORING_TOP_N } from "../src/lib/scoring.ts";

let failures = 0;
const assert = (cond, msg) => {
  if (!cond) { console.error("  ✗ " + msg); failures++; }
  else console.log("  ✓ " + msg);
};

console.log("\n== 1. max_possible_score matches sum of signal weights ==");
for (const e of KNOWLEDGE_BASE) {
  const actual = computeMaxScore(e.signals);
  assert(actual === e.max_possible_score, `${e.target}: declared ${e.max_possible_score}, computed ${actual}`);
}

console.log("\n== 2. every signal key exists in taxonomy (symptom/condition) ==");
const symptomKeys = new Set(Object.values(SYMPTOM_TAXONOMY).flat().map(s => s.key));
const condKeys = new Set(CONDITION_TAXONOMY.map(c => c.key));
const demoKeys = new Set(["age_over_60","bmi_high","bmi_overweight","bmi_low","low_sun_exposure","heavy_menstrual_periods"]);
for (const e of KNOWLEDGE_BASE) {
  for (const s of e.signals) {
    const set = s.type === "symptom" ? symptomKeys : s.type === "condition" ? condKeys : demoKeys;
    assert(set.has(s.key), `${e.target} -> ${s.type}:${s.key} present in taxonomy`);
  }
}

console.log("\n== 3. targets are unique ==");
const seen = new Set();
for (const e of KNOWLEDGE_BASE) {
  assert(!seen.has(e.target), `unique target ${e.target}`);
  seen.add(e.target);
}
const nCat = c => KNOWLEDGE_BASE.filter(e => e.category === c).length;
assert(nCat("nutrient") === 26, `26 nutrient targets (got ${nCat("nutrient")})`);
assert(nCat("hormone") === 6, `6 hormone targets (got ${nCat("hormone")})`);
assert(nCat("organ_flag") === 2, `2 organ-flag targets (got ${nCat("organ_flag")})`);
assert(KNOWLEDGE_BASE.length === 34, `34 targets total (got ${KNOWLEDGE_BASE.length})`);

console.log("\n== 4. BMI derivation ==");
assert(Math.round(computeBmi(170, 65)) === 22, "170cm/65kg ~= 22 BMI");
assert(computeBmi(0, 65) === null, "zero height -> null BMI");

console.log("\n== 5. realistic B12 profile (vegan, numbness, tingling, fatigue) ==");
const sub = {
  height_cm: 170, weight_kg: 65, age: 35, sex: "female",
  low_sun_exposure: false, heavy_menstrual_periods: false,
  conditions: ["vegetarian_or_vegan"],
  symptoms: ["fatigue", "numbness", "tingling", "memory_loss"],
};
const set = buildSignalSet(sub);
assert(set.has("vegetarian_or_vegan"), "vegan signal in set");
const results = scoreSubmission(sub);
const b12 = results.find(r => r.target === "vitamin_b12_deficiency");
assert(b12 !== undefined, "B12 deficiency surfaces");
// A vegan with the classic B12-neuro cluster should surface B12 as the #1 nutrient result and
// at least a "moderate" likelihood. We assert rank + band rather than a raw %, because the raw %
// is a fraction of every possible signal — adding drug-induced causes (metformin/PPI/etc.) to the
// KB legitimately lowers it, so a fixed %-threshold is the wrong invariant. See likelihoodBand().
const topNutrient = results.find(r => r.category === "nutrient");
assert(topNutrient?.target === "vitamin_b12_deficiency", `B12 is top nutrient (got ${topNutrient?.target})`);
assert(b12 && likelihoodBand(b12.match_score_pct) !== "low", `B12 at least moderate likelihood (${b12?.match_score_pct}%, ${b12 && likelihoodBand(b12.match_score_pct)})`);
assert(results.every(r => r.match_score_pct <= 95), "no result above 95%");
assert(results.every(r => r.category !== "organ_flag" || r.match_score_pct <= 60), "organ flags capped at 60%");
console.log("  → top results:", results.slice(0,5).map(r => `${r.display_name} ${r.match_score_pct}%`).join(", "));

console.log("\n== 6a. sex-gating: low-T never shows for female, menopause/PCOS never for male ==");
const femaleLowT = scoreSubmission({ height_cm:165, weight_kg:60, age:45, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["low_testosterone","erectile_dysfunction"], symptoms:["low_libido","fatigue","muscle_weakness","depression"] });
assert(!femaleLowT.some(r => r.target === "low_testosterone_pattern"), "low-T suppressed for female");
const maleMeno = scoreSubmission({ height_cm:175, weight_kg:80, age:52, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:[], symptoms:["night_sweats","mood_swings","insomnia","weight_gain","joint_pain"] });
assert(!maleMeno.some(r => r.target === "menopause_perimenopause_pattern"), "menopause suppressed for male");
assert(!maleMeno.some(r => r.target === "pcos_insulin_resistance_pattern"), "PCOS suppressed for male");
const maleLowT = scoreSubmission({ height_cm:175, weight_kg:88, age:62, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["low_testosterone","erectile_dysfunction"], symptoms:["low_libido","fatigue","muscle_weakness"] });
assert(maleLowT.some(r => r.target === "low_testosterone_pattern"), "low-T surfaces for male");

console.log("\n== 6b. cross-refs: smoker→VitC, menopause→Calcium/VitD, alcohol→B1 ==");
const smoker = scoreSubmission({ height_cm:170, weight_kg:70, age:40, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["smoker"], symptoms:["bleeding_gums","bruising"] });
const vitC = smoker.find(r => r.target === "vitamin_c_deficiency");
assert(vitC && vitC.matched_signals.some(m => m.key === "smoker"), "smoker contributes to Vitamin C");
const meno = scoreSubmission({ height_cm:160, weight_kg:70, age:53, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["menopause"], symptoms:["bone_pain","weak_bones"] });
assert(meno.find(r => r.target === "calcium_deficiency")?.matched_signals.some(m => m.key === "menopause"), "menopause contributes to Calcium");
assert(meno.find(r => r.target === "vitamin_d_deficiency")?.matched_signals.some(m => m.key === "menopause"), "menopause contributes to Vitamin D");
const alc = scoreSubmission({ height_cm:170, weight_kg:70, age:45, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["heavy_alcohol_use"], symptoms:["confusion","numbness","tingling"] });
assert(alc.find(r => r.target === "vitamin_b1_deficiency")?.matched_signals.some(m => m.key === "heavy_alcohol_use"), "alcohol contributes to Vitamin B1");

console.log("\n== 6c. real-world cases from user testing ==");
// Case 2: F, BMI 32, numbness + migraine(headache) + borderline anemia + joint pain -> must NOT be empty
const case2 = scoreSubmission({ height_cm:160, weight_kg:82, age:47, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["obesity","chronic_migraine"], symptoms:["numbness","headache","anemia","joint_pain"] });
assert(case2.length > 0, `Case 2 now yields results (got ${case2.length})`);
assert(case2.some(r => r.target === "magnesium_deficiency"), "Case 2 surfaces Magnesium (migraine link)");
// Anemia + fatigue + pale skin should make iron a clear top hit.
const anemiaCluster = scoreSubmission({ height_cm:160, weight_kg:60, age:35, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:true, conditions:[], symptoms:["anemia","fatigue","pale_skin"] });
assert(anemiaCluster[0]?.target === "iron_deficiency", "anemia+fatigue+pale skin -> Iron is #1");
// Case 3: F, 23, stress + missed periods + acne + irregular -> must surface PCOS and/or cortisol
const case3 = scoreSubmission({ height_cm:160, weight_kg:55, age:23, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:[], symptoms:["irregular_periods","acne","chronic_stress"] });
assert(case3.length > 0, `Case 3 now yields results (got ${case3.length})`);
assert(case3.some(r => r.target === "pcos_insulin_resistance_pattern"), "Case 3 surfaces PCOS");
assert(case3.some(r => r.target === "cortisol_stress_pattern"), "Case 3 surfaces Cortisol/stress pattern");

console.log("\n== 6d. weight-status: measured BMI overrides self-report; self-report used if no BMI ==");
const setObese = buildSignalSet({ height_cm:160, weight_kg:82, age:40, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:[], symptoms:["bmi_low"] });
assert(setObese.has("bmi_high") && !setObese.has("bmi_low"), "measured obese BMI beats a mistaken 'underweight' tick");
const setOverweight = buildSignalSet({ height_cm:170, weight_kg:78, age:40, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:[], symptoms:[] });
assert(setOverweight.has("bmi_overweight"), "BMI ~27 derives bmi_overweight");
const setNoBmi = buildSignalSet({ height_cm:0, weight_kg:0, age:40, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:[], symptoms:["bmi_high"] });
assert(setNoBmi.has("bmi_high"), "self-reported obese used when BMI can't be computed");

console.log("\n== 6e. medication-induced depletion: drugs feed the right deficiencies ==");
// Metformin depletes B12: a long-term-metformin patient with fatigue + tingling (the classic
// B12-neuropathy pair) should surface B12 — the drug reinforces the symptom pattern.
const metforminCase = scoreSubmission({ height_cm:170, weight_kg:80, age:55, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["med_metformin"], symptoms:["fatigue","tingling"] });
assert(metforminCase.some(r => r.target === "vitamin_b12_deficiency"), "metformin + neuro symptoms surfaces B12");
// Diuretic should raise potassium and magnesium.
const diureticCase = scoreSubmission({ height_cm:165, weight_kg:70, age:60, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["med_diuretic"], symptoms:["muscle_cramps"] });
assert(diureticCase.some(r => r.target === "potassium_deficiency"), "diuretic surfaces potassium");
assert(diureticCase.some(r => r.target === "magnesium_deficiency"), "diuretic surfaces magnesium");
// Isoniazid should raise B6.
const inhCase = scoreSubmission({ height_cm:170, weight_kg:65, age:40, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["med_isoniazid"], symptoms:["tingling"] });
assert(inhCase.some(r => r.target === "vitamin_b6_deficiency"), "isoniazid surfaces B6");
// Every medication/procedure key must be a real, scoped condition in the taxonomy (no typos).
const medKeys = ["med_metformin","med_ppi","med_diuretic","med_isoniazid","med_methotrexate","med_steroids","bariatric_surgery"];
const condKeySet = new Set(CONDITION_TAXONOMY.map(c => c.key));
for (const k of medKeys) assert(condKeySet.has(k), `medication '${k}' exists in condition taxonomy`);

console.log("\n== 6f. prevalence damping: rare deficiencies don't outrank common ones ==");
// A vegan with non-specific neuro symptoms must surface B12 (common) above B5 (rare, damped).
const veganNeuro = scoreSubmission({ height_cm:175, weight_kg:70, age:35, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["vegetarian_or_vegan"], symptoms:["fatigue","numbness","tingling","memory_loss"] });
const b12i = veganNeuro.findIndex(r => r.target === "vitamin_b12_deficiency");
const b5i = veganNeuro.findIndex(r => r.target === "vitamin_b5_deficiency");
assert(b12i !== -1 && (b5i === -1 || b12i < b5i), `B12 ranks above rare B5 (b12 idx ${b12i}, b5 idx ${b5i})`);
// Every damped entry must carry a prevalence in (0,1]; undamped entries omit it (treated as 1).
for (const e of KNOWLEDGE_BASE) {
  if (e.prevalence !== undefined) assert(e.prevalence > 0 && e.prevalence <= 1, `${e.target} prevalence in (0,1]`);
}

console.log("\n== 6g. new minerals: surface for the right signals, rare ones stay damped ==");
// Chromium should appear for blood-sugar swings + insulin resistance.
const chromCase = scoreSubmission({ height_cm:165, weight_kg:85, age:45, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["prediabetes_insulin_resistance"], symptoms:["blood_sugar_swings","fatigue"] });
assert(chromCase.some(r => r.target === "chromium_deficiency"), "chromium surfaces for blood-sugar swings + insulin resistance");
// Copper should surface with anemia + neuro signs (its characteristic combo).
const copperCase = scoreSubmission({ height_cm:170, weight_kg:65, age:50, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:["bariatric_surgery"], symptoms:["anemia","numbness","poor_coordination"] });
assert(copperCase.some(r => r.target === "copper_deficiency"), "copper surfaces with anemia + neuro");
// Rare minerals must never top a classic iron presentation.
const ironTop = scoreSubmission({ height_cm:160, weight_kg:55, age:30, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:true, conditions:[], symptoms:["anemia","fatigue","pale_skin","hair_loss","brittle_nails"] });
const rareOnTop = ["manganese_deficiency","phosphorus_deficiency","fluoride_deficiency"].includes(ironTop[0]?.target);
assert(ironTop[0]?.target === "iron_deficiency" && !rareOnTop, `iron tops classic anemia case (got ${ironTop[0]?.target})`);

console.log("\n== 6h. top-N denominator: cardinal symptoms score strongly despite long lists ==");
// effectiveDenominator = sum of the N heaviest weights, so it never exceeds the full sum and
// isn't inflated by a long tail of secondary signals.
assert(SCORING_TOP_N >= 4 && SCORING_TOP_N <= 10, `SCORING_TOP_N is a sane window (${SCORING_TOP_N})`);
for (const e of KNOWLEDGE_BASE) {
  const full = computeMaxScore(e.signals);
  const eff = effectiveDenominator(e.signals);
  assert(eff <= full && eff > 0, `${e.target}: effective denom ${eff} within (0, ${full}]`);
}
// A magnesium-heavy presentation (its two cardinal-ish signs) now lands at least "moderate",
// where dividing by the full list previously buried it at "low".
const mgCase = scoreSubmission({ height_cm:160, weight_kg:82, age:47, sex:"female", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:[], symptoms:["numbness","migraine","anemia","joint_pain"] });
const mg = mgCase.find(r => r.target === "magnesium_deficiency");
assert(mg && likelihoodBand(mg.match_score_pct) !== "low", `magnesium reaches ≥moderate on numbness+migraine (${mg?.match_score_pct}%)`);
// A textbook iron case should now read clearly "high", not a mid "moderate".
const ironHi = scoreSubmission({ height_cm:158, weight_kg:68, age:34, sex:"female", low_sun_exposure:true, heavy_menstrual_periods:true, conditions:[], symptoms:["anemia","fatigue","pale_skin","hair_loss","brittle_nails"] });
assert(likelihoodBand(ironHi[0].match_score_pct) === "high", `classic iron case reads high (${ironHi[0].match_score_pct}%)`);

console.log("\n== 7. empty submission -> no results ==");
const empty = scoreSubmission({ height_cm:170, weight_kg:65, age:25, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:[], symptoms:[] });
assert(empty.length === 0, `empty input yields 0 results (got ${empty.length})`);

console.log(`\n${failures === 0 ? "✅ ALL PASSED" : `❌ ${failures} FAILURES`}\n`);
process.exit(failures === 0 ? 0 : 1);
