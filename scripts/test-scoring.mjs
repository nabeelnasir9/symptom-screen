// Standalone sanity test for the scoring engine + KB integrity.
// Run: node --experimental-strip-types scripts/test-scoring.mjs  (Node 22+)
import { KNOWLEDGE_BASE, computeMaxScore, SYMPTOM_TAXONOMY, CONDITION_TAXONOMY } from "../src/lib/knowledge-base.ts";
import { scoreSubmission, buildSignalSet, computeBmi } from "../src/lib/scoring.ts";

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
assert(KNOWLEDGE_BASE.length === 24, `24 targets total (got ${KNOWLEDGE_BASE.length})`);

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
assert(b12 && b12.match_score_pct >= 40, `B12 score reasonable (${b12?.match_score_pct}%)`);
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

console.log("\n== 7. empty submission -> no results ==");
const empty = scoreSubmission({ height_cm:170, weight_kg:65, age:25, sex:"male", low_sun_exposure:false, heavy_menstrual_periods:false, conditions:[], symptoms:[] });
assert(empty.length === 0, `empty input yields 0 results (got ${empty.length})`);

console.log(`\n${failures === 0 ? "✅ ALL PASSED" : `❌ ${failures} FAILURES`}\n`);
process.exit(failures === 0 ? 0 : 1);
