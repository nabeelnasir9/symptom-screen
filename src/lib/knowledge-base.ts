// lib/knowledge-base.ts
// Static, versioned knowledge base — no database. Editing means editing this file + redeploying.
// Content per KNOWLEDGE-BASE.md: 16 nutrients, 5 hormone patterns, 2 organ flags = 23 targets.
//
// Weights are drawn from textbook-level clinical associations (NIH ODS fact sheets, Mayo Clinic
// references, Medindia-style checkers). Have a medical reviewer sanity-check before launch.

import type {
  ConditionDef,
  KnowledgeBaseEntry,
  SymptomDef,
} from "./types";

/** Bump when scoring weights change so old shared links still render their original results. */
export const KB_VERSION = 4;

/** Advisory (organ_flag) cards never display above this match %, per spec Section 1 / KB note 4. */
export const ORGAN_FLAG_MAX_PCT = 60;

/** Global cap — never show 100%, to reinforce "this is not certainty". */
export const GLOBAL_MAX_PCT = 95;

/** Results below this match % are dropped as noise. Set at 10 (not higher) so genuinely
 *  diffuse or early presentations — a client arriving with just one or two mild signals,
 *  which is the common walk-in case — still surface their best low-confidence candidates
 *  (clearly labelled "Low likelihood") rather than returning an empty, discouraging result.
 *  As the KB grew, common deficiencies' denominators rose, so a lone "fatigue" was slipping
 *  below the old threshold — 10 keeps that walk-in from hitting a blank screen. */
export const MIN_SCORE_PCT = 10;

// ---------------------------------------------------------------------------
// Symptom taxonomy — one category per symptom (drives the tabbed picker UI).
// The scoring engine reads across all categories at once; tabs are only for organizing input.
// ---------------------------------------------------------------------------

export const SYMPTOM_CATEGORIES = [
  "Behavior",
  "Circulation",
  "Digestive",
  "Eye",
  "Immunity",
  "Musculoskeletal",
  "Nerves",
  "Skin",
  "Other",
] as const;

export type SymptomCategory = (typeof SYMPTOM_CATEGORIES)[number];

export const SYMPTOM_TAXONOMY: Record<SymptomCategory, SymptomDef[]> = {
  Behavior: [
    { key: "confusion", label: "Confusion", synonyms: ["brain fog", "disorientation"] },
    { key: "depression", label: "Depression", synonyms: ["low mood", "sadness"] },
    { key: "irritability", label: "Irritability", synonyms: ["short temper", "moody"] },
    { key: "insomnia", label: "Insomnia", synonyms: ["can't sleep", "trouble sleeping"] },
    { key: "chronic_stress", label: "Chronic stress", synonyms: ["over stress", "burnout", "high cortisol", "long-term stress"] },
    { key: "stress", label: "Stress / feeling stressed", synonyms: ["stressed", "under pressure", "tension", "overwhelmed"] },
    { key: "anxiety", label: "Anxiety / nervousness", synonyms: ["anxious", "nervous", "on edge", "worried", "panicky"] },
    { key: "mood_swings", label: "Mood swings", synonyms: ["emotional ups and downs"] },
    { key: "blood_sugar_swings", label: "Blood sugar swings", synonyms: ["sugar crashes", "hypoglycemia", "unstable blood sugar", "sugar cravings"] },
    { key: "eating_disorder", label: "Eating disorder" },
    { key: "seizures", label: "Seizures", synonyms: ["fits", "convulsions"] },
  ],
  Circulation: [
    { key: "anemia", label: "Anemia", synonyms: ["low blood", "low hemoglobin"] },
    { key: "abnormal_heart_rhythm", label: "Abnormal heart rhythm", synonyms: ["palpitations", "irregular heartbeat"] },
    { key: "high_blood_pressure", label: "High blood pressure", synonyms: ["hypertension", "high BP"] },
    { key: "low_blood_pressure", label: "Low blood pressure / dizzy on standing", synonyms: ["low BP", "hypotension", "lightheaded standing up", "postural dizziness"] },
    { key: "shortness_of_breath", label: "Shortness of breath", synonyms: ["breathlessness", "out of breath"] },
    { key: "bleeding", label: "Bleeding", synonyms: ["excessive bleeding"] },
  ],
  Digestive: [
    { key: "abdominal_pain", label: "Abdominal pain", synonyms: ["stomach ache", "belly pain"] },
    { key: "bloating", label: "Bloating", synonyms: ["gas", "gassy"] },
    { key: "constipation", label: "Constipation" },
    { key: "diarrhea", label: "Diarrhea", synonyms: ["loose motions"] },
    { key: "malabsorption", label: "Malabsorption" },
    { key: "poor_appetite", label: "Poor appetite", synonyms: ["loss of appetite", "not hungry"] },
    { key: "nausea", label: "Nausea", synonyms: ["feeling sick"] },
    { key: "vomiting", label: "Vomiting", synonyms: ["throwing up"] },
  ],
  Eye: [
    { key: "blurred_vision", label: "Blurred vision", synonyms: ["fuzzy vision"] },
    { key: "dry_eyes", label: "Dry eyes" },
    { key: "night_blindness", label: "Night blindness", synonyms: ["can't see in the dark"] },
    { key: "photophobia", label: "Light sensitivity", synonyms: ["photophobia", "sensitive to light"] },
    { key: "double_vision", label: "Double vision", synonyms: ["seeing double"] },
  ],
  Immunity: [
    { key: "weak_immunity", label: "Weak immunity", synonyms: ["frequent infections", "always sick", "low immunity"] },
  ],
  Musculoskeletal: [
    { key: "bone_pain", label: "Bone pain", synonyms: ["aching bones"] },
    { key: "joint_pain", label: "Joint pain", synonyms: ["aching joints", "stiff joints"] },
    { key: "muscle_cramps", label: "Muscle cramps", synonyms: ["cramps", "spasms"] },
    { key: "muscle_weakness", label: "Muscle weakness", synonyms: ["weak muscles"] },
    { key: "muscle_ache", label: "Muscle aches / soreness", synonyms: ["muscle pain", "aching muscles", "body aches", "sore muscles", "myalgia"] },
    { key: "weak_bones", label: "Weak bones", synonyms: ["brittle bones", "osteoporosis"] },
    { key: "poor_bone_growth", label: "Poor bone growth" },
  ],
  Nerves: [
    { key: "headache", label: "Headache", synonyms: ["head pain"] },
    { key: "migraine", label: "Migraine attacks", synonyms: ["migraines", "severe headache", "throbbing headache with aura"] },
    { key: "numbness", label: "Numbness", synonyms: ["hands going numb", "haath sunn hona", "numb hands"] },
    { key: "tingling", label: "Tingling", synonyms: ["pins and needles", "jhunjhuni"] },
    { key: "memory_loss", label: "Memory loss", synonyms: ["forgetfulness"] },
    { key: "dementia", label: "Dementia" },
    { key: "vertigo", label: "Vertigo", synonyms: ["spinning", "balance problems"] },
    { key: "poor_coordination", label: "Poor coordination", synonyms: ["clumsiness", "unsteady", "balance problems", "ataxia"] },
  ],
  Skin: [
    { key: "acne", label: "Acne", synonyms: ["pimples"] },
    { key: "dry_skin", label: "Dry skin" },
    { key: "itchy_skin", label: "Itchy skin", synonyms: ["itching"] },
    { key: "bumpy_skin", label: "Bumpy skin", synonyms: ["keratosis", "rough skin"] },
    { key: "dermatitis", label: "Dermatitis", synonyms: ["skin inflammation"] },
    { key: "pale_skin", label: "Pale skin", synonyms: ["pallor", "looking pale"] },
    { key: "skin_darkening", label: "Skin darkening (patchy)", synonyms: ["hyperpigmentation", "darkening skin", "bronzing", "dark patches"] },
    { key: "bruising", label: "Easy bruising", synonyms: ["bruises easily"] },
    { key: "skin_rash", label: "Skin rash", synonyms: ["rash"] },
  ],
  Other: [
    { key: "fatigue", label: "Fatigue", synonyms: ["tiredness", "always tired", "exhaustion"] },
    { key: "bad_teeth", label: "Bad teeth" },
    { key: "bleeding_gums", label: "Bleeding gums" },
    { key: "blood_in_stools", label: "Blood in stools", synonyms: ["blood in stool"] },
    { key: "brittle_nails", label: "Brittle nails", synonyms: ["weak nails"] },
    { key: "nail_white_spots", label: "White spots on nails", synonyms: ["white marks on nails", "spots on nails", "leukonychia"] },
    { key: "chest_pain", label: "Chest pain" },
    { key: "dehydration", label: "Dehydration" },
    { key: "delayed_growth", label: "Delayed growth" },
    { key: "dizziness", label: "Dizziness", synonyms: ["lightheaded"] },
    { key: "fluid_loss", label: "Fluid loss" },
    { key: "general_weakness", label: "General weakness", synonyms: ["feeling weak", "kamzori"] },
    { key: "goitre", label: "Goitre", synonyms: ["enlarged thyroid", "neck swelling", "goiter"] },
    { key: "hair_loss", label: "Hair loss", synonyms: ["balding", "hair fall"] },
    { key: "hot_flashes", label: "Hot flashes", synonyms: ["hot flushes", "sudden heat"], sex: "female" },
    { key: "night_sweats", label: "Night sweats", synonyms: ["sweating at night"] },
    { key: "infertility", label: "Infertility", synonyms: ["trouble conceiving"] },
    { key: "irregular_periods", label: "Irregular periods", synonyms: ["missed periods", "irregular menstruation"], sex: "female" },
    { key: "jaundice", label: "Jaundice", synonyms: ["yellow skin", "yellow eyes"] },
    { key: "lethargy", label: "Lethargy", synonyms: ["sluggishness"] },
    { key: "loss_of_taste_smell", label: "Loss of taste/smell", synonyms: ["can't taste", "can't smell"] },
    { key: "low_libido", label: "Low libido", synonyms: ["low sex drive", "reduced desire"] },
    { key: "salt_cravings", label: "Salt cravings", synonyms: ["craving salty food", "want salt"] },
    { key: "poor_wound_healing", label: "Poor wound healing", synonyms: ["slow healing", "wounds don't heal"] },
    { key: "premature_gray_hair", label: "Premature gray hair", synonyms: ["early graying"] },
    { key: "mouth_sores", label: "Mouth sores", synonyms: ["ulcers in mouth"] },
    { key: "cracked_mouth_corners", label: "Cracked corners of mouth", synonyms: ["angular cheilitis", "cracked lips", "sore lips", "cheilosis"] },
    { key: "sore_tongue", label: "Sore / inflamed tongue", synonyms: ["glossitis", "swollen tongue", "smooth tongue", "red tongue"] },
    { key: "burning_feet", label: "Burning feet", synonyms: ["burning sensation in feet", "hot feet"] },
    { key: "swelling_hands_feet", label: "Swelling of hands/feet", synonyms: ["edema", "swollen feet"] },
    { key: "swollen_throat", label: "Swollen throat" },
    { key: "tooth_cavities", label: "Tooth cavities", synonyms: ["cavities"] },
    { key: "vaginal_dryness", label: "Vaginal dryness", sex: "female" },
    { key: "weight_gain", label: "Weight gain" },
    { key: "weight_loss", label: "Weight loss" },
    // Weight-status self-reports. These share signal keys with the BMI-derived signals
    // (bmi_low / bmi_overweight / bmi_high) so whether the flag comes from measured BMI or
    // from the user ticking the box, it feeds the same scoring — see normalizeWeightStatus().
    { key: "bmi_low", label: "Underweight", synonyms: ["thin", "too skinny"] },
    { key: "bmi_overweight", label: "Overweight", synonyms: ["over weight"] },
    { key: "bmi_high", label: "Obese", synonyms: ["obesity"] },
  ],
};

/** Flat lookup: symptom key -> label, for rendering matched signals anywhere. */
export const SYMPTOM_LABELS: Record<string, string> = Object.values(
  SYMPTOM_TAXONOMY,
)
  .flat()
  .reduce<Record<string, string>>((acc, s) => {
    acc[s.key] = s.label;
    return acc;
  }, {});

// ---------------------------------------------------------------------------
// Condition taxonomy — the Step 2 multi-select. Scoped by sex: females see
// female + general, males see male + general.
// ---------------------------------------------------------------------------

export const CONDITION_TAXONOMY: ConditionDef[] = [
  // ---- Female-specific ----
  { key: "pcos", label: "PCOS", synonyms: ["polycystic ovary syndrome"], scope: "female" },
  { key: "endometriosis", label: "Endometriosis", scope: "female" },
  { key: "uterine_fibroids", label: "Uterine fibroids", scope: "female" },
  { key: "ovarian_cysts", label: "Ovarian cysts", scope: "female" },
  { key: "pms_pmdd", label: "PMS / PMDD", scope: "female" },
  { key: "menopause", label: "Menopause", scope: "female" },
  { key: "perimenopause", label: "Perimenopause", scope: "female" },
  { key: "pregnancy", label: "Pregnancy", synonyms: ["pregnant"], scope: "female" },
  { key: "postpartum", label: "Postpartum", synonyms: ["after childbirth"], scope: "female" },
  { key: "gestational_diabetes_history", label: "Gestational diabetes (history)", scope: "female" },
  { key: "recurrent_uti_vaginal_infection", label: "Recurrent UTI / vaginal infection", scope: "female" },
  { key: "fibrocystic_breast_changes", label: "Fibrocystic breast changes", scope: "female" },
  { key: "female_infertility", label: "Female infertility", scope: "female" },

  // ---- Male-specific ----
  { key: "low_testosterone", label: "Low testosterone", synonyms: ["low T", "hypogonadism"], scope: "male" },
  { key: "bph_enlarged_prostate", label: "Enlarged prostate (BPH)", scope: "male" },
  { key: "prostatitis", label: "Prostatitis", scope: "male" },
  { key: "erectile_dysfunction", label: "Erectile dysfunction", synonyms: ["ED"], scope: "male" },
  { key: "male_infertility_low_sperm_count", label: "Male infertility / low sperm count", scope: "male" },
  { key: "gynecomastia", label: "Gynecomastia", synonyms: ["male breast enlargement"], scope: "male" },
  { key: "varicocele", label: "Varicocele", scope: "male" },

  // ---- General ----
  { key: "thyroid_hypothyroid", label: "Hypothyroidism", synonyms: ["underactive thyroid", "low thyroid"], scope: "general" },
  { key: "thyroid_hyperthyroid", label: "Hyperthyroidism", synonyms: ["overactive thyroid"], scope: "general" },
  { key: "goiter", label: "Goiter", synonyms: ["thyroid swelling"], scope: "general" },
  { key: "piles", label: "Piles", synonyms: ["hemorrhoids"], scope: "general" },
  { key: "kidney_stones", label: "Kidney stones", scope: "general" },
  { key: "kidney_disease", label: "Kidney disease", scope: "general" },
  { key: "liver_disease", label: "Liver disease", scope: "general" },
  { key: "obesity", label: "Obesity", scope: "general" },
  { key: "diabetes_type1", label: "Type 1 diabetes", scope: "general" },
  { key: "diabetes_type2", label: "Type 2 diabetes", scope: "general" },
  { key: "prediabetes_insulin_resistance", label: "Prediabetes / insulin resistance", scope: "general" },
  { key: "vegetarian_or_vegan", label: "Vegetarian / Vegan diet", synonyms: ["veg", "plant-based"], scope: "general" },
  { key: "hypertension", label: "Hypertension", synonyms: ["high blood pressure"], scope: "general" },
  { key: "high_cholesterol", label: "High cholesterol", scope: "general" },
  { key: "asthma", label: "Asthma", scope: "general" },
  { key: "seasonal_allergies", label: "Seasonal allergies", scope: "general" },
  { key: "eczema", label: "Eczema", scope: "general" },
  { key: "psoriasis", label: "Psoriasis", scope: "general" },
  { key: "ibs", label: "IBS", synonyms: ["irritable bowel"], scope: "general" },
  { key: "gerd_acid_reflux", label: "GERD / acid reflux", scope: "general" },
  { key: "celiac_disease", label: "Celiac disease", scope: "general" },
  { key: "lactose_intolerance", label: "Lactose intolerance", scope: "general" },
  { key: "osteoporosis", label: "Osteoporosis", scope: "general" },
  { key: "osteoarthritis", label: "Osteoarthritis", scope: "general" },
  { key: "rheumatoid_arthritis", label: "Rheumatoid arthritis", scope: "general" },
  { key: "gout", label: "Gout", scope: "general" },
  { key: "chronic_migraine", label: "Chronic migraine", scope: "general" },
  { key: "anxiety_disorder", label: "Anxiety disorder", scope: "general" },
  { key: "clinical_depression", label: "Clinical depression", scope: "general" },
  { key: "sleep_apnea", label: "Sleep apnea", scope: "general" },
  { key: "varicose_veins", label: "Varicose veins", scope: "general" },
  { key: "autoimmune_disorder_other", label: "Other autoimmune disorder", scope: "general" },
  { key: "smoker", label: "Smoker", synonyms: ["I smoke"], scope: "general" },
  { key: "heavy_alcohol_use", label: "Heavy alcohol use", scope: "general" },

  // ---- Medications & procedures (drug-induced depletion) ----
  // Modelled as conditions so they feed the same scoring path. Links are the well-established,
  // reference-grade ones (Cleveland Clinic "Vitamin Deficiency" causes section + NIH ODS):
  // metformin→B12, PPIs→B12/iron/calcium/magnesium, loop/thiazide diuretics→potassium/magnesium,
  // isoniazid→B6, methotrexate/DMARDs→folate, long-term steroids→calcium & vitamin D,
  // bariatric surgery→B12/iron/calcium/vitamin D (broad malabsorption).
  { key: "med_metformin", label: "Metformin", synonyms: ["Glucophage", "diabetes tablet"], scope: "general" },
  { key: "med_ppi", label: "Acid reducer (PPI: omeprazole / pantoprazole)", synonyms: ["omeprazole", "pantoprazole", "PPI", "Nexium", "Losec"], scope: "general" },
  { key: "med_diuretic", label: "Diuretic (water pill)", synonyms: ["furosemide", "Lasix", "hydrochlorothiazide", "water tablet"], scope: "general" },
  { key: "med_isoniazid", label: "Isoniazid (TB medication)", synonyms: ["INH", "TB medicine"], scope: "general" },
  { key: "med_methotrexate", label: "Methotrexate / DMARD", synonyms: ["methotrexate", "sulfasalazine", "DMARD"], scope: "general" },
  { key: "med_steroids", label: "Long-term steroids", synonyms: ["prednisone", "prednisolone", "corticosteroids"], scope: "general" },
  { key: "bariatric_surgery", label: "Weight-loss (bariatric) surgery", synonyms: ["gastric bypass", "gastric sleeve", "stomach surgery"], scope: "general" },
];

/**
 * Keys in CONDITION_TAXONOMY that are medications / procedures rather than diagnoses. They stay
 * `scope: "general"` so scoring and sex-gating are untouched, but the picker groups them under
 * their own "Medications & procedures" heading so users read them as "things I take/had", not
 * "conditions I've been diagnosed with".
 */
export const MEDICATION_KEYS: ReadonlySet<string> = new Set([
  "med_metformin",
  "med_ppi",
  "med_diuretic",
  "med_isoniazid",
  "med_methotrexate",
  "med_steroids",
  "bariatric_surgery",
]);

export const CONDITION_LABELS: Record<string, string> = CONDITION_TAXONOMY.reduce<
  Record<string, string>
>((acc, c) => {
  acc[c.key] = c.label;
  return acc;
}, {});

/** Human labels for the derived demographic signals (for matched-signal display). */
export const DEMOGRAPHIC_LABELS: Record<string, string> = {
  age_over_60: "Age over 60",
  bmi_high: "Obese (BMI ≥ 30)",
  bmi_overweight: "Overweight (BMI 25–30)",
  bmi_low: "Underweight (BMI < 18.5)",
  low_sun_exposure: "Low sun exposure",
  heavy_menstrual_periods: "Heavy menstrual periods",
};

/** Combined label lookup across all signal types. */
export function labelForSignal(type: string, key: string): string {
  if (type === "symptom") return SYMPTOM_LABELS[key] ?? key;
  if (type === "condition") return CONDITION_LABELS[key] ?? key;
  if (type === "demographic") return DEMOGRAPHIC_LABELS[key] ?? key;
  return key;
}

// ---------------------------------------------------------------------------
// Knowledge base entries
// ---------------------------------------------------------------------------

export const KNOWLEDGE_BASE: KnowledgeBaseEntry[] = [
  // ---------------- NUTRIENTS ----------------
  {
    target: "iron_deficiency",
    category: "nutrient",
    display_name: "Iron Deficiency (Anemia)",
    normal_range: { low: 30, high: 300, unit: "ng/mL ferritin (approx., varies by sex)" },
    low_condition_name: "Iron Deficiency Anemia",
    high_condition_name: "Hemochromatosis (iron overload)",
    confirming_lab_test: "Serum ferritin + complete blood count (CBC)",
    signals: [
      // Anemia / low hemoglobin is the defining sign of iron deficiency — weighted highest.
      { type: "symptom", key: "anemia", weight: 5, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 4, onset: "early" },
      { type: "symptom", key: "pale_skin", weight: 4, onset: "early" },
      { type: "symptom", key: "general_weakness", weight: 3, onset: "early" },
      { type: "symptom", key: "dizziness", weight: 2, onset: "early" },
      { type: "symptom", key: "headache", weight: 2, onset: "early" },
      { type: "symptom", key: "hair_loss", weight: 2, onset: "early" },
      { type: "symptom", key: "brittle_nails", weight: 3, onset: "late" },
      { type: "symptom", key: "shortness_of_breath", weight: 4, onset: "late" },
      { type: "symptom", key: "tingling", weight: 2, onset: "late" },
      // Additional iron-deficiency signs named in the reference table.
      { type: "symptom", key: "abnormal_heart_rhythm", weight: 2, onset: "late" },
      { type: "symptom", key: "cracked_mouth_corners", weight: 2, onset: "late" },
      { type: "condition", key: "vegetarian_or_vegan", weight: 2 },
      { type: "condition", key: "pregnancy", weight: 2 },
      // Drug/procedure-induced: PPIs cut stomach acid needed for iron absorption; bariatric
      // surgery bypasses the main iron-absorbing duodenum; celiac damages the absorbing mucosa.
      { type: "condition", key: "med_ppi", weight: 2 },
      { type: "condition", key: "bariatric_surgery", weight: 3 },
      { type: "condition", key: "celiac_disease", weight: 3 },
      { type: "demographic", key: "heavy_menstrual_periods", weight: 3 },
    ],
    max_possible_score: 50,
    food_sources: ["Red meat", "Spinach", "Lentils", "Fortified cereals", "Pumpkin seeds"],
  },
  {
    target: "vitamin_b12_deficiency",
    category: "nutrient",
    display_name: "Vitamin B12 Deficiency",
    normal_range: { low: 200, high: 900, unit: "pg/mL" },
    low_condition_name: "Vitamin B12 Deficiency (Pernicious Anemia if autoimmune)",
    high_condition_name: "Rarely clinically significant when elevated",
    confirming_lab_test: "Serum B12 + methylmalonic acid (MMA)",
    signals: [
      { type: "symptom", key: "anemia", weight: 3, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 3, onset: "early" },
      { type: "symptom", key: "general_weakness", weight: 2, onset: "early" },
      { type: "symptom", key: "pale_skin", weight: 2, onset: "early" },
      { type: "symptom", key: "depression", weight: 2, onset: "early" },
      { type: "symptom", key: "vertigo", weight: 2, onset: "early" },
      { type: "symptom", key: "numbness", weight: 4, onset: "late" },
      { type: "symptom", key: "tingling", weight: 4, onset: "late" },
      { type: "symptom", key: "memory_loss", weight: 3, onset: "late" },
      { type: "symptom", key: "mouth_sores", weight: 3, onset: "late" },
      // Glossitis (sore, smooth tongue) is a classic B12 sign; SOB & dizziness are early
      // anemia symptoms named in the Lesson 7 reference.
      { type: "symptom", key: "sore_tongue", weight: 3, onset: "late" },
      { type: "symptom", key: "shortness_of_breath", weight: 2, onset: "early" },
      { type: "symptom", key: "dizziness", weight: 2, onset: "early" },
      // Sub-acute combined degeneration of the cord → loss of coordination (ataxia).
      { type: "symptom", key: "poor_coordination", weight: 3, onset: "late" },
      { type: "condition", key: "vegetarian_or_vegan", weight: 3 },
      // Cross-ref: alcohol impairs B-vitamin absorption (KB implementation note).
      { type: "condition", key: "heavy_alcohol_use", weight: 2 },
      // Cross-ref: type-2 diabetes commonly depletes B12 (largely via metformin).
      { type: "condition", key: "diabetes_type2", weight: 2 },
      // Drug/procedure-induced (Cleveland Clinic causes section): metformin & PPIs are the two
      // classic B12-depleting drugs; bariatric surgery removes intrinsic-factor–producing tissue.
      { type: "condition", key: "med_metformin", weight: 3 },
      { type: "condition", key: "med_ppi", weight: 2 },
      { type: "condition", key: "bariatric_surgery", weight: 3 },
      // Autoimmune destruction of gastric parietal cells → pernicious anemia (article-named cause).
      { type: "condition", key: "autoimmune_disorder_other", weight: 2 },
      { type: "demographic", key: "age_over_60", weight: 2 },
    ],
    max_possible_score: 57,
    food_sources: ["Meat", "Eggs", "Dairy", "Fortified cereals", "Fish"],
  },
  {
    target: "vitamin_d_deficiency",
    category: "nutrient",
    display_name: "Vitamin D Deficiency",
    normal_range: { low: 20, high: 50, unit: "ng/mL" },
    low_condition_name: "Vitamin D Deficiency",
    high_condition_name: "Hypervitaminosis D",
    confirming_lab_test: "25-hydroxy vitamin D blood test",
    signals: [
      { type: "symptom", key: "fatigue", weight: 3, onset: "early" },
      { type: "symptom", key: "muscle_weakness", weight: 4, onset: "early" },
      // Diffuse muscle aches are a common vitamin-D-deficiency presentation.
      { type: "symptom", key: "muscle_ache", weight: 3, onset: "early" },
      { type: "symptom", key: "bone_pain", weight: 5, onset: "late" },
      { type: "symptom", key: "weak_bones", weight: 4, onset: "late" },
      { type: "condition", key: "obesity", weight: 2 },
      // Cross-ref: post-menopausal bone-density drop raises deficiency risk (KB note #22).
      { type: "condition", key: "menopause", weight: 2 },
      { type: "condition", key: "perimenopause", weight: 2 },
      { type: "condition", key: "osteoporosis", weight: 2 },
      // Higher body fat sequesters vitamin D — obese/overweight raises deficiency risk.
      { type: "demographic", key: "bmi_high", weight: 2 },
      { type: "demographic", key: "bmi_overweight", weight: 1 },
      { type: "demographic", key: "low_sun_exposure", weight: 3 },
      // Drug/procedure-induced: long-term steroids impair vitamin-D-dependent calcium handling;
      // bariatric surgery reduces fat-soluble-vitamin absorption.
      { type: "condition", key: "med_steroids", weight: 2 },
      { type: "condition", key: "bariatric_surgery", weight: 2 },
      // Fat-soluble vitamin — celiac malabsorption reduces uptake.
      { type: "condition", key: "celiac_disease", weight: 2 },
      { type: "demographic", key: "age_over_60", weight: 2 },
    ],
    max_possible_score: 41,
    food_sources: ["Fatty fish", "Egg yolks", "Fortified dairy", "Sunlight exposure"],
  },
  {
    target: "calcium_deficiency",
    category: "nutrient",
    display_name: "Calcium Deficiency",
    normal_range: { low: 8.5, high: 10.5, unit: "mg/dL" },
    low_condition_name: "Hypocalcemia",
    high_condition_name: "Hypercalcemia",
    confirming_lab_test: "Serum calcium (total + ionized)",
    signals: [
      { type: "symptom", key: "muscle_cramps", weight: 4, onset: "early" },
      { type: "symptom", key: "tingling", weight: 3, onset: "late" },
      { type: "symptom", key: "weak_bones", weight: 5, onset: "late" },
      { type: "symptom", key: "bone_pain", weight: 4, onset: "late" },
      { type: "symptom", key: "brittle_nails", weight: 2, onset: "late" },
      { type: "symptom", key: "seizures", weight: 5, onset: "late" },
      // Cross-ref: menopause / osteoporosis raise calcium-deficiency risk (KB note #22).
      { type: "condition", key: "menopause", weight: 2 },
      { type: "condition", key: "perimenopause", weight: 2 },
      { type: "condition", key: "osteoporosis", weight: 2 },
      { type: "condition", key: "lactose_intolerance", weight: 2 },
      // Drug/procedure-induced: PPIs reduce acid-dependent calcium absorption; long-term
      // steroids promote calcium loss; bariatric surgery limits absorption.
      { type: "condition", key: "med_ppi", weight: 1 },
      { type: "condition", key: "med_steroids", weight: 2 },
      { type: "condition", key: "bariatric_surgery", weight: 2 },
      // Celiac malabsorption (+ associated low vitamin D) reduces calcium uptake.
      { type: "condition", key: "celiac_disease", weight: 2 },
      { type: "demographic", key: "age_over_60", weight: 2 },
    ],
    max_possible_score: 40,
    food_sources: ["Dairy products", "Soybeans", "Leafy greens", "Fig", "Fish", "Nuts"],
  },
  {
    target: "magnesium_deficiency",
    category: "nutrient",
    display_name: "Magnesium Deficiency",
    normal_range: { low: 1.7, high: 2.2, unit: "mg/dL" },
    low_condition_name: "Hypomagnesemia",
    high_condition_name: "Hypermagnesemia",
    confirming_lab_test: "Serum magnesium",
    signals: [
      { type: "symptom", key: "muscle_cramps", weight: 4, onset: "early" },
      { type: "symptom", key: "tingling", weight: 3, onset: "early" },
      { type: "symptom", key: "numbness", weight: 2, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "insomnia", weight: 2, onset: "early" },
      { type: "symptom", key: "muscle_weakness", weight: 3, onset: "early" },
      { type: "symptom", key: "muscle_ache", weight: 2, onset: "early" },
      // Magnesium deficiency is a well-established migraine/headache trigger.
      { type: "symptom", key: "headache", weight: 3, onset: "early" },
      { type: "symptom", key: "migraine", weight: 3, onset: "early" },
      // Low magnesium is linked to stress/anxiety and poor stress resilience.
      { type: "symptom", key: "stress", weight: 2, onset: "early" },
      { type: "symptom", key: "anxiety", weight: 2, onset: "early" },
      { type: "symptom", key: "abnormal_heart_rhythm", weight: 3, onset: "late" },
      // Cross-ref: alcohol depletes magnesium; chronic migraine ties to low magnesium.
      { type: "condition", key: "heavy_alcohol_use", weight: 2 },
      { type: "condition", key: "chronic_migraine", weight: 3 },
      // Drug-induced: long-term PPI use and diuretics both cause renal/gut magnesium loss
      // (FDA has a standing warning on PPI-associated hypomagnesemia).
      { type: "condition", key: "med_ppi", weight: 2 },
      { type: "condition", key: "med_diuretic", weight: 3 },
    ],
    max_possible_score: 41,
    food_sources: ["Nuts", "Seeds", "Whole grains", "Leafy greens", "Dark chocolate"],
  },
  {
    target: "zinc_deficiency",
    category: "nutrient",
    display_name: "Zinc Deficiency",
    normal_range: { low: 60, high: 120, unit: "mcg/dL" },
    low_condition_name: "Zinc Deficiency",
    high_condition_name: "Zinc Toxicity",
    confirming_lab_test: "Serum zinc",
    signals: [
      { type: "symptom", key: "hair_loss", weight: 3, onset: "early" },
      { type: "symptom", key: "loss_of_taste_smell", weight: 4, onset: "early" },
      { type: "symptom", key: "weak_immunity", weight: 3, onset: "early" },
      { type: "symptom", key: "poor_wound_healing", weight: 3, onset: "late" },
      { type: "symptom", key: "skin_rash", weight: 2, onset: "late" },
      { type: "symptom", key: "delayed_growth", weight: 3, onset: "late" },
      // White spots/bands on nails (leukonychia) are a recognised zinc-deficiency sign.
      { type: "symptom", key: "nail_white_spots", weight: 2, onset: "late" },
      { type: "condition", key: "vegetarian_or_vegan", weight: 2 },
      // Procedure-induced: bariatric surgery is a recognised cause of zinc malabsorption.
      { type: "condition", key: "bariatric_surgery", weight: 2 },
    ],
    max_possible_score: 24,
    food_sources: ["Meat", "Shellfish", "Legumes", "Seeds", "Nuts"],
  },
  {
    target: "folate_deficiency",
    category: "nutrient",
    display_name: "Folate (Vitamin B9) Deficiency",
    normal_range: { low: 2.7, high: 17, unit: "ng/mL" },
    low_condition_name: "Folate Deficiency Anemia",
    high_condition_name: "Rarely clinically significant when elevated",
    confirming_lab_test: "Serum folate",
    signals: [
      { type: "symptom", key: "anemia", weight: 3, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 3, onset: "early" },
      { type: "symptom", key: "pale_skin", weight: 2, onset: "early" },
      { type: "symptom", key: "irritability", weight: 2, onset: "early" },
      { type: "symptom", key: "general_weakness", weight: 2, onset: "early" },
      { type: "symptom", key: "mouth_sores", weight: 3, onset: "late" },
      // Glossitis (sore tongue) is a recognised folate-deficiency sign (Lesson 7).
      { type: "symptom", key: "sore_tongue", weight: 2, onset: "late" },
      // Cheilosis (cracked lips/corners) is a listed folate sign alongside B2/B6.
      { type: "symptom", key: "cracked_mouth_corners", weight: 1, onset: "late" },
      // Palpitations, headache and forgetfulness are named folate-deficiency signs (reference table).
      { type: "symptom", key: "abnormal_heart_rhythm", weight: 2, onset: "late" },
      { type: "symptom", key: "headache", weight: 1, onset: "early" },
      { type: "symptom", key: "memory_loss", weight: 1, onset: "late" },
      { type: "condition", key: "pregnancy", weight: 3 },
      // Cross-ref: alcohol impairs folate absorption.
      { type: "condition", key: "heavy_alcohol_use", weight: 2 },
      // Drug-induced: methotrexate is a folate antagonist; sulfasalazine (a DMARD, named in the
      // Cleveland Clinic causes list) impairs folate absorption.
      { type: "condition", key: "med_methotrexate", weight: 3 },
      // Celiac damages the jejunum where folate is absorbed.
      { type: "condition", key: "celiac_disease", weight: 2 },
    ],
    max_possible_score: 32,
    food_sources: ["Leafy greens", "Beans", "Citrus fruits", "Fortified grains"],
  },
  {
    target: "vitamin_a_deficiency",
    category: "nutrient",
    display_name: "Vitamin A Deficiency",
    normal_range: { low: 20, high: 60, unit: "mcg/dL (retinol, approx.)" },
    low_condition_name: "Vitamin A Deficiency (Xerophthalmia if severe)",
    high_condition_name: "Hypervitaminosis A",
    confirming_lab_test: "Serum retinol",
    signals: [
      { type: "symptom", key: "night_blindness", weight: 5, onset: "early" },
      { type: "symptom", key: "dry_eyes", weight: 3, onset: "early" },
      { type: "symptom", key: "photophobia", weight: 2, onset: "early" },
      { type: "symptom", key: "dry_skin", weight: 2, onset: "early" },
      { type: "symptom", key: "weak_immunity", weight: 2, onset: "early" },
      { type: "symptom", key: "poor_wound_healing", weight: 2, onset: "late" },
    ],
    max_possible_score: 16,
    food_sources: ["Carrots", "Sweet potato", "Spinach", "Liver", "Eggs"],
  },
  {
    target: "vitamin_c_deficiency",
    category: "nutrient",
    display_name: "Vitamin C Deficiency",
    normal_range: { low: 0.4, high: 2.0, unit: "mg/dL" },
    low_condition_name: "Scurvy",
    high_condition_name: "Rarely clinically significant when elevated",
    confirming_lab_test: "Serum ascorbic acid",
    signals: [
      { type: "symptom", key: "bleeding_gums", weight: 4, onset: "early" },
      { type: "symptom", key: "irritability", weight: 2, onset: "early" },
      { type: "symptom", key: "general_weakness", weight: 2, onset: "early" },
      { type: "symptom", key: "bumpy_skin", weight: 2, onset: "early" },
      { type: "symptom", key: "dry_skin", weight: 2, onset: "early" },
      { type: "symptom", key: "poor_wound_healing", weight: 3, onset: "late" },
      { type: "symptom", key: "bruising", weight: 3, onset: "late" },
      { type: "symptom", key: "jaundice", weight: 2, onset: "late" },
      // Cross-ref: smoking depletes vitamin C (KB implementation note).
      { type: "condition", key: "smoker", weight: 3 },
    ],
    max_possible_score: 23,
    food_sources: ["Orange", "Capsicum", "Papaya", "Guava", "Kiwi", "Broccoli"],
  },
  {
    target: "vitamin_k_deficiency",
    category: "nutrient",
    display_name: "Vitamin K Deficiency",
    normal_range: { low: 0.2, high: 3.2, unit: "ng/mL" },
    low_condition_name: "Vitamin K Deficiency",
    high_condition_name: "Rarely clinically significant when elevated",
    confirming_lab_test: "Prothrombin time (PT/INR)",
    // Dietary vitamin K deficiency is uncommon in adults (gut flora + leafy greens); mildly damped.
    prevalence: 0.7,
    signals: [
      { type: "symptom", key: "bleeding", weight: 5, onset: "late" },
      { type: "symptom", key: "blood_in_stools", weight: 4, onset: "late" },
      { type: "symptom", key: "bruising", weight: 3, onset: "late" },
    ],
    max_possible_score: 12,
    food_sources: ["Spinach", "Broccoli", "Fig", "Cabbage", "Nuts"],
  },
  {
    target: "potassium_deficiency",
    category: "nutrient",
    display_name: "Potassium Deficiency",
    normal_range: { low: 3.5, high: 5.0, unit: "mEq/L" },
    low_condition_name: "Hypokalemia",
    high_condition_name: "Hyperkalemia",
    confirming_lab_test: "Serum potassium (basic metabolic panel)",
    signals: [
      { type: "symptom", key: "muscle_cramps", weight: 3, onset: "early" },
      { type: "symptom", key: "muscle_weakness", weight: 3, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "constipation", weight: 2, onset: "early" },
      { type: "symptom", key: "abnormal_heart_rhythm", weight: 4, onset: "late" },
      // Drug-induced: loop & thiazide diuretics are the classic cause of potassium wasting
      // (Cleveland Clinic causes section names diuretics).
      { type: "condition", key: "med_diuretic", weight: 4 },
    ],
    max_possible_score: 18,
    food_sources: ["Banana", "Potato", "Spinach", "Beans", "Avocado"],
  },
  {
    target: "sodium_chloride_deficiency",
    category: "nutrient",
    display_name: "Sodium/Chloride (Electrolyte) Imbalance",
    normal_range: { low: 135, high: 145, unit: "mEq/L (sodium)" },
    low_condition_name: "Hyponatremia / Hypochloremia",
    high_condition_name: "Hypernatremia",
    confirming_lab_test: "Basic metabolic panel (sodium, chloride)",
    signals: [
      { type: "symptom", key: "dehydration", weight: 4, onset: "early" },
      { type: "symptom", key: "general_weakness", weight: 2, onset: "early" },
      { type: "symptom", key: "dizziness", weight: 2, onset: "early" },
      { type: "symptom", key: "nausea", weight: 2, onset: "early" },
      { type: "symptom", key: "fluid_loss", weight: 3, onset: "early" },
      { type: "symptom", key: "confusion", weight: 3, onset: "late" },
    ],
    max_possible_score: 16,
    food_sources: ["Table salt (in moderation)", "Tomato", "Celery", "Dairy", "Shrimp"],
  },
  {
    target: "vitamin_b1_deficiency",
    category: "nutrient",
    display_name: "Vitamin B1 (Thiamine) Deficiency",
    normal_range: { low: 70, high: 180, unit: "nmol/L" },
    low_condition_name: "Beriberi",
    high_condition_name: "Rarely clinically significant when elevated",
    confirming_lab_test: "Erythrocyte transketolase activity or plasma thiamine",
    // Thiamine deficiency is uncommon outside alcohol use / malabsorption; mildly damped.
    prevalence: 0.7,
    signals: [
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "confusion", weight: 3, onset: "late" },
      { type: "symptom", key: "numbness", weight: 3, onset: "late" },
      { type: "symptom", key: "tingling", weight: 3, onset: "late" },
      { type: "symptom", key: "muscle_weakness", weight: 3, onset: "late" },
      { type: "symptom", key: "abnormal_heart_rhythm", weight: 3, onset: "late" },
      // Early thiamine-deficiency signs named in the reference table: anorexia, weight loss,
      // cracked lips.
      { type: "symptom", key: "poor_appetite", weight: 2, onset: "early" },
      { type: "symptom", key: "weight_loss", weight: 1, onset: "early" },
      { type: "symptom", key: "cracked_mouth_corners", weight: 1, onset: "early" },
      // Cross-ref: alcohol is a classic driver of thiamine deficiency.
      { type: "condition", key: "heavy_alcohol_use", weight: 3 },
      // Drug-induced: chronic loop-diuretic (furosemide) use increases urinary thiamine loss.
      { type: "condition", key: "med_diuretic", weight: 2 },
    ],
    max_possible_score: 26,
    food_sources: ["Whole grains", "Pork", "Legumes", "Nuts", "Seeds"],
  },
  {
    target: "vitamin_b6_deficiency",
    category: "nutrient",
    display_name: "Vitamin B6 Deficiency",
    normal_range: { low: 5, high: 50, unit: "mcg/L" },
    low_condition_name: "Vitamin B6 Deficiency",
    high_condition_name: "Vitamin B6 Toxicity (rare, usually from supplements)",
    confirming_lab_test: "Plasma pyridoxal 5'-phosphate (PLP)",
    signals: [
      { type: "symptom", key: "irritability", weight: 2, onset: "early" },
      { type: "symptom", key: "depression", weight: 2, onset: "early" },
      // B6 is a cofactor for serotonin/GABA synthesis — low B6 is linked to anxiety & low mood.
      { type: "symptom", key: "anxiety", weight: 2, onset: "early" },
      { type: "symptom", key: "confusion", weight: 2, onset: "late" },
      { type: "symptom", key: "mouth_sores", weight: 2, onset: "late" },
      // Angular cheilitis + glossitis are classic B6 signs (Lesson 7: cracked/sore lips, inflamed tongue).
      { type: "symptom", key: "cracked_mouth_corners", weight: 2, onset: "early" },
      { type: "symptom", key: "sore_tongue", weight: 2, onset: "early" },
      { type: "symptom", key: "numbness", weight: 3, onset: "late" },
      { type: "symptom", key: "tingling", weight: 3, onset: "late" },
      { type: "symptom", key: "skin_rash", weight: 2, onset: "late" },
      { type: "symptom", key: "weak_immunity", weight: 2, onset: "early" },
      // Poor coordination + insomnia are named B6-deficiency signs in the reference table.
      { type: "symptom", key: "poor_coordination", weight: 2, onset: "late" },
      { type: "symptom", key: "insomnia", weight: 1, onset: "early" },
      // Cleveland Clinic lists B6 among the anemia-causing B-vitamin deficiencies.
      { type: "symptom", key: "anemia", weight: 2, onset: "late" },
      // Drug-induced: isoniazid (TB therapy) is the textbook B6 antagonist — co-prescribed with B6.
      { type: "condition", key: "med_isoniazid", weight: 4 },
    ],
    max_possible_score: 33,
    food_sources: ["Chickpeas", "Poultry", "Fish", "Potatoes", "Bananas"],
  },
  {
    target: "omega_3_deficiency",
    category: "nutrient",
    display_name: "Omega-3 Fatty Acid Deficiency",
    normal_range: { low: 4, high: 8, unit: "% Omega-3 Index (approx.)" },
    low_condition_name: "Omega-3 Deficiency",
    high_condition_name: "Not typically clinically significant when elevated",
    confirming_lab_test: "Omega-3 Index blood test",
    signals: [
      { type: "symptom", key: "dry_skin", weight: 2, onset: "early" },
      { type: "symptom", key: "dry_eyes", weight: 2, onset: "early" },
      { type: "symptom", key: "memory_loss", weight: 2, onset: "late" },
      { type: "symptom", key: "depression", weight: 2, onset: "early" },
      { type: "symptom", key: "joint_pain", weight: 2, onset: "early" },
      { type: "symptom", key: "bone_pain", weight: 1, onset: "early" },
    ],
    max_possible_score: 11,
    food_sources: ["Fatty fish", "Flaxseeds", "Walnuts", "Chia seeds"],
  },
  {
    target: "iodine_deficiency",
    category: "nutrient",
    display_name: "Iodine Deficiency",
    normal_range: { low: 100, high: 199, unit: "mcg/L (urinary iodine)" },
    low_condition_name: "Iodine Deficiency (can lead to Goiter)",
    high_condition_name: "Iodine Toxicity",
    confirming_lab_test: "Urinary iodine concentration + thyroid panel",
    signals: [
      { type: "symptom", key: "goitre", weight: 5, onset: "late" },
      { type: "symptom", key: "swollen_throat", weight: 3, onset: "early" },
      { type: "symptom", key: "weight_gain", weight: 2, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "lethargy", weight: 2, onset: "early" },
      { type: "symptom", key: "dry_skin", weight: 1, onset: "early" },
      { type: "condition", key: "goiter", weight: 5 },
    ],
    max_possible_score: 20,
    food_sources: ["Iodized salt", "Seafood", "Dairy", "Eggs"],
  },
  {
    target: "vitamin_e_deficiency",
    category: "nutrient",
    display_name: "Vitamin E Deficiency",
    normal_range: { low: 5.5, high: 17, unit: "mg/L (alpha-tocopherol)" },
    low_condition_name: "Vitamin E Deficiency",
    high_condition_name: "Vitamin E Toxicity (rare, usually from supplements)",
    confirming_lab_test: "Serum alpha-tocopherol",
    // Dietary vitamin E deficiency is rare outside fat-malabsorption states.
    prevalence: 0.6,
    signals: [
      // Vitamin E deficiency is primarily neuromuscular — nerve/muscle signs dominate.
      { type: "symptom", key: "muscle_weakness", weight: 4, onset: "early" },
      { type: "symptom", key: "poor_coordination", weight: 4, onset: "late" },
      { type: "symptom", key: "numbness", weight: 3, onset: "late" },
      { type: "symptom", key: "tingling", weight: 3, onset: "late" },
      { type: "symptom", key: "muscle_cramps", weight: 2, onset: "early" },
      { type: "symptom", key: "anemia", weight: 2, onset: "late" },
      { type: "symptom", key: "weak_immunity", weight: 2, onset: "early" },
      { type: "symptom", key: "blurred_vision", weight: 2, onset: "late" },
      // Fat-soluble vitamin — fat malabsorption is the usual real-world cause.
      { type: "condition", key: "celiac_disease", weight: 2 },
      { type: "condition", key: "liver_disease", weight: 2 },
      { type: "condition", key: "bariatric_surgery", weight: 2 },
    ],
    max_possible_score: 28,
    food_sources: ["Vegetable oils", "Almonds", "Sunflower seeds", "Spinach", "Avocado"],
  },
  {
    target: "vitamin_b2_deficiency",
    category: "nutrient",
    display_name: "Vitamin B2 (Riboflavin) Deficiency",
    normal_range: { low: 4, high: 24, unit: "mcg/dL (erythrocyte riboflavin, approx.)" },
    low_condition_name: "Ariboflavinosis",
    high_condition_name: "Rarely clinically significant when elevated",
    confirming_lab_test: "Erythrocyte glutathione reductase activity coefficient (EGRAC)",
    // Riboflavin deficiency is uncommon in the developed world (dairy/fortification).
    prevalence: 0.6,
    signals: [
      // Oral-ocular-cutaneous triad is the classic riboflavin-deficiency picture.
      { type: "symptom", key: "cracked_mouth_corners", weight: 4, onset: "early" },
      { type: "symptom", key: "sore_tongue", weight: 4, onset: "early" },
      { type: "symptom", key: "photophobia", weight: 3, onset: "early" },
      { type: "symptom", key: "dry_eyes", weight: 2, onset: "early" },
      { type: "symptom", key: "skin_rash", weight: 2, onset: "early" },
      { type: "symptom", key: "dermatitis", weight: 2, onset: "early" },
      { type: "symptom", key: "swollen_throat", weight: 2, onset: "early" },
      { type: "symptom", key: "anemia", weight: 2, onset: "late" },
      // Riboflavin has established evidence as migraine prophylaxis — low B2 ties to migraines.
      { type: "symptom", key: "migraine", weight: 2, onset: "early" },
      { type: "condition", key: "vegetarian_or_vegan", weight: 2 },
      { type: "condition", key: "heavy_alcohol_use", weight: 2 },
    ],
    max_possible_score: 27,
    food_sources: ["Dairy", "Eggs", "Lean meat", "Green vegetables", "Fortified cereals"],
  },
  {
    target: "vitamin_b3_deficiency",
    category: "nutrient",
    display_name: "Vitamin B3 (Niacin) Deficiency",
    normal_range: { low: 0.5, high: 8.4, unit: "mg/L (approx.)" },
    low_condition_name: "Pellagra",
    high_condition_name: "Niacin flush / toxicity (usually from supplements)",
    confirming_lab_test: "Urinary N-methylnicotinamide (or clinical diagnosis of pellagra)",
    // Pellagra is rare where diets aren't maize-dominant; damped accordingly.
    prevalence: 0.6,
    signals: [
      // Pellagra's classic 4 D's: dermatitis, diarrhea, dementia (+ death if untreated).
      { type: "symptom", key: "dermatitis", weight: 4, onset: "late" },
      { type: "symptom", key: "diarrhea", weight: 3, onset: "early" },
      { type: "symptom", key: "confusion", weight: 3, onset: "late" },
      { type: "symptom", key: "dementia", weight: 3, onset: "late" },
      { type: "symptom", key: "poor_appetite", weight: 2, onset: "early" },
      // Bright-red/beefy sore tongue is a cardinal pellagra sign — weighted a bit higher.
      { type: "symptom", key: "sore_tongue", weight: 3, onset: "early" },
      { type: "symptom", key: "skin_rash", weight: 2, onset: "early" },
      { type: "symptom", key: "depression", weight: 2, onset: "early" },
      // Further niacin-deficiency signs named in the reference table.
      { type: "symptom", key: "dizziness", weight: 1, onset: "early" },
      { type: "symptom", key: "headache", weight: 1, onset: "early" },
      { type: "symptom", key: "insomnia", weight: 1, onset: "early" },
      { type: "condition", key: "heavy_alcohol_use", weight: 2 },
    ],
    max_possible_score: 27,
    food_sources: ["Meat", "Poultry", "Fish", "Peanuts", "Whole grains"],
  },
  {
    target: "vitamin_b5_deficiency",
    category: "nutrient",
    display_name: "Vitamin B5 (Pantothenic Acid) Deficiency",
    normal_range: { low: 1.6, high: 2.7, unit: "µmol/L (whole blood, approx.)" },
    low_condition_name: "Pantothenic Acid Deficiency (rare)",
    high_condition_name: "Rarely clinically significant when elevated",
    confirming_lab_test: "Whole-blood pantothenic acid (specialist test; deficiency is rare)",
    // Isolated B5 deficiency is exceptionally rare — heavily damped so it stays a low-confidence
    // "possible" candidate rather than topping the list off non-specific symptoms.
    prevalence: 0.4,
    signals: [
      // B5 deficiency is rare and mostly non-specific; "burning feet syndrome" is its one
      // semi-characteristic sign. Weighted modestly so it never dominates over specific matches.
      { type: "symptom", key: "burning_feet", weight: 4, onset: "late" },
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "general_weakness", weight: 2, onset: "early" },
      { type: "symptom", key: "numbness", weight: 2, onset: "late" },
      { type: "symptom", key: "tingling", weight: 2, onset: "late" },
      { type: "symptom", key: "insomnia", weight: 1, onset: "early" },
      { type: "symptom", key: "irritability", weight: 1, onset: "early" },
    ],
    max_possible_score: 14,
    food_sources: ["Meat", "Eggs", "Avocado", "Broccoli", "Whole grains"],
  },
  {
    target: "copper_deficiency",
    category: "nutrient",
    display_name: "Copper Deficiency",
    normal_range: { low: 70, high: 140, unit: "mcg/dL" },
    low_condition_name: "Copper Deficiency",
    high_condition_name: "Copper Toxicity / Wilson's disease",
    confirming_lab_test: "Serum copper + ceruloplasmin",
    // Uncommon; classically seen with high zinc intake, malabsorption, or post-bariatric surgery.
    // Damped enough that its non-specific signs (fatigue, hair loss) don't push it up a common
    // iron presentation — it should surface mainly on its anemia + neuro combination.
    prevalence: 0.55,
    signals: [
      // Copper deficiency causes an iron-unresponsive anemia + neutropenia, plus neuro signs.
      { type: "symptom", key: "anemia", weight: 4, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "pale_skin", weight: 2, onset: "early" },
      { type: "symptom", key: "hair_loss", weight: 2, onset: "early" },
      { type: "symptom", key: "premature_gray_hair", weight: 2, onset: "late" },
      { type: "symptom", key: "dry_skin", weight: 1, onset: "early" },
      { type: "symptom", key: "weak_immunity", weight: 2, onset: "early" },
      { type: "symptom", key: "numbness", weight: 2, onset: "late" },
      { type: "symptom", key: "poor_coordination", weight: 2, onset: "late" },
      // High supplemental zinc is the classic driver of copper deficiency; bariatric surgery too.
      { type: "condition", key: "bariatric_surgery", weight: 2 },
    ],
    max_possible_score: 21,
    food_sources: ["Liver", "Shellfish", "Nuts", "Seeds", "Whole grains", "Beans"],
  },
  {
    target: "selenium_deficiency",
    category: "nutrient",
    display_name: "Selenium Deficiency",
    normal_range: { low: 70, high: 150, unit: "mcg/L" },
    low_condition_name: "Selenium Deficiency",
    high_condition_name: "Selenosis (toxicity)",
    confirming_lab_test: "Serum selenium (or glutathione peroxidase activity)",
    // Uncommon outside selenium-poor soil regions; relevant to thyroid function. Damped so its
    // non-specific signs don't rank it above common deficiencies — it should surface mainly
    // alongside thyroid dysfunction.
    prevalence: 0.55,
    signals: [
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "muscle_weakness", weight: 3, onset: "early" },
      { type: "symptom", key: "hair_loss", weight: 2, onset: "early" },
      { type: "symptom", key: "weak_immunity", weight: 2, onset: "early" },
      { type: "symptom", key: "brittle_nails", weight: 2, onset: "late" },
      // Selenium is needed for thyroid-hormone conversion — deficiency ties to thyroid dysfunction.
      { type: "condition", key: "thyroid_hypothyroid", weight: 3 },
      { type: "condition", key: "autoimmune_disorder_other", weight: 2 },
    ],
    max_possible_score: 16,
    food_sources: ["Brazil nuts", "Seafood", "Eggs", "Poultry", "Whole grains"],
  },
  {
    target: "chromium_deficiency",
    category: "nutrient",
    display_name: "Chromium Deficiency",
    normal_range: { low: 0.05, high: 0.5, unit: "µg/L (approx., poorly standardized)" },
    low_condition_name: "Chromium Deficiency (impaired glucose tolerance)",
    high_condition_name: "Chromium Toxicity (rare, occupational)",
    confirming_lab_test: "No reliable routine test — assessed clinically (fasting glucose / HbA1c context)",
    // Frank chromium deficiency is rare and its signal list is short (small denominator), so it's
    // heavily damped — it should stay a low-confidence sidebar around glucose issues, never
    // outranking a common deficiency (e.g. B12 in a diabetic-on-metformin with neuropathy).
    prevalence: 0.35,
    signals: [
      { type: "symptom", key: "blood_sugar_swings", weight: 4, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "condition", key: "prediabetes_insulin_resistance", weight: 3 },
      { type: "condition", key: "diabetes_type2", weight: 2 },
    ],
    max_possible_score: 11,
    food_sources: ["Broccoli", "Whole grains", "Meat", "Nuts", "Brewer's yeast"],
  },
  {
    target: "phosphorus_deficiency",
    category: "nutrient",
    display_name: "Phosphorus Deficiency",
    normal_range: { low: 2.5, high: 4.5, unit: "mg/dL" },
    low_condition_name: "Hypophosphatemia",
    high_condition_name: "Hyperphosphatemia",
    confirming_lab_test: "Serum phosphate",
    // Dietary deficiency is rare (phosphorus is abundant in food); usually secondary to illness.
    prevalence: 0.4,
    signals: [
      { type: "symptom", key: "general_weakness", weight: 3, onset: "early" },
      { type: "symptom", key: "bone_pain", weight: 3, onset: "late" },
      { type: "symptom", key: "poor_appetite", weight: 2, onset: "early" },
      { type: "symptom", key: "muscle_weakness", weight: 2, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 1, onset: "early" },
    ],
    max_possible_score: 11,
    food_sources: ["Chicken", "Milk", "Lentils", "Egg yolks", "Nuts", "Cheese"],
  },
  {
    target: "manganese_deficiency",
    category: "nutrient",
    display_name: "Manganese Deficiency",
    normal_range: { low: 4, high: 15, unit: "µg/L (approx.)" },
    low_condition_name: "Manganese Deficiency (rare)",
    high_condition_name: "Manganese Toxicity (usually inhalational/occupational)",
    confirming_lab_test: "Whole-blood manganese (specialist test; deficiency is rare)",
    // Genuinely rare, short signal list — heavily damped so it stays a low-confidence possibility.
    prevalence: 0.35,
    signals: [
      { type: "symptom", key: "dermatitis", weight: 3, onset: "late" },
      { type: "symptom", key: "memory_loss", weight: 2, onset: "late" },
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "irritability", weight: 2, onset: "early" },
      { type: "symptom", key: "weak_bones", weight: 2, onset: "late" },
      { type: "symptom", key: "blood_sugar_swings", weight: 1, onset: "early" },
    ],
    max_possible_score: 12,
    food_sources: ["Nuts", "Legumes", "Whole grains", "Leafy greens", "Tea"],
  },
  {
    target: "fluoride_deficiency",
    category: "nutrient",
    display_name: "Fluoride Inadequacy (Dental)",
    normal_range: null,
    low_condition_name: "Increased dental caries risk",
    high_condition_name: "Fluorosis (excess)",
    confirming_lab_test: "Assessed clinically / via dental exam (no routine blood test)",
    // Not a classic "deficiency" — a dental-caries risk flag. Damped to stay low-confidence.
    prevalence: 0.5,
    signals: [
      { type: "symptom", key: "tooth_cavities", weight: 4, onset: "early" },
      { type: "symptom", key: "bad_teeth", weight: 3, onset: "early" },
      { type: "symptom", key: "weak_bones", weight: 1, onset: "late" },
    ],
    max_possible_score: 8,
    food_sources: ["Fluoridated water", "Tea", "Marine fish", "Fluoride toothpaste (topical)"],
  },

  // ---------------- HORMONE PATTERNS ----------------
  {
    target: "thyroid_hypothyroid_pattern",
    category: "hormone",
    display_name: "Hypothyroid Pattern",
    normal_range: { low: 0.4, high: 4.0, unit: "mIU/L (TSH)" },
    low_condition_name: "N/A (this flag is for elevated TSH / underactive thyroid)",
    high_condition_name: "Hypothyroidism",
    confirming_lab_test: "Thyroid panel: TSH, Free T4, Free T3",
    signals: [
      { type: "symptom", key: "fatigue", weight: 3, onset: "early" },
      { type: "symptom", key: "weight_gain", weight: 3, onset: "early" },
      { type: "symptom", key: "lethargy", weight: 3, onset: "early" },
      { type: "symptom", key: "dry_skin", weight: 2, onset: "early" },
      { type: "symptom", key: "hair_loss", weight: 2, onset: "early" },
      { type: "symptom", key: "constipation", weight: 2, onset: "early" },
      { type: "symptom", key: "depression", weight: 2, onset: "early" },
      { type: "symptom", key: "irregular_periods", weight: 2, onset: "early" },
      { type: "symptom", key: "memory_loss", weight: 2, onset: "late" },
      { type: "symptom", key: "goitre", weight: 3, onset: "late" },
      { type: "symptom", key: "swollen_throat", weight: 2, onset: "late" },
      { type: "condition", key: "thyroid_hypothyroid", weight: 8 },
    ],
    max_possible_score: 34,
    food_sources: null,
    note: "Consult an endocrinologist for a full thyroid panel.",
  },
  {
    target: "thyroid_hyperthyroid_pattern",
    category: "hormone",
    display_name: "Hyperthyroid Pattern",
    normal_range: { low: 0.4, high: 4.0, unit: "mIU/L (TSH)" },
    low_condition_name: "Hyperthyroidism",
    high_condition_name: "N/A (this flag is for suppressed TSH / overactive thyroid)",
    confirming_lab_test: "Thyroid panel: TSH, Free T4, Free T3",
    signals: [
      { type: "symptom", key: "weight_loss", weight: 3, onset: "early" },
      { type: "symptom", key: "abnormal_heart_rhythm", weight: 3, onset: "early" },
      { type: "symptom", key: "irritability", weight: 2, onset: "early" },
      { type: "symptom", key: "insomnia", weight: 2, onset: "early" },
      { type: "symptom", key: "diarrhea", weight: 2, onset: "early" },
      { type: "symptom", key: "goitre", weight: 3, onset: "late" },
      { type: "symptom", key: "swollen_throat", weight: 2, onset: "late" },
      { type: "condition", key: "thyroid_hyperthyroid", weight: 8 },
    ],
    max_possible_score: 25,
    food_sources: null,
    note: "Consult an endocrinologist for a full thyroid panel.",
  },
  {
    target: "pcos_insulin_resistance_pattern",
    category: "hormone",
    display_name: "PCOS / Insulin Resistance Pattern",
    normal_range: null,
    low_condition_name: null,
    high_condition_name: "PCOS (Polycystic Ovary Syndrome)",
    confirming_lab_test:
      "Pelvic ultrasound + hormone panel (LH, FSH, testosterone) + fasting insulin/glucose",
    signals: [
      // Irregular/missed periods is the cardinal PCOS sign — heavily weighted so that a woman
      // reporting it plus one more sign (acne, hair loss, weight gain) reliably surfaces PCOS.
      { type: "symptom", key: "irregular_periods", weight: 6, onset: "early" },
      { type: "symptom", key: "acne", weight: 3, onset: "early" },
      { type: "symptom", key: "hair_loss", weight: 3, onset: "early" },
      { type: "symptom", key: "weight_gain", weight: 3, onset: "early" },
      { type: "symptom", key: "chronic_stress", weight: 1, onset: "early" },
      { type: "symptom", key: "infertility", weight: 3, onset: "late" },
      { type: "condition", key: "pcos", weight: 8 },
      { type: "condition", key: "obesity", weight: 2 },
      { type: "condition", key: "prediabetes_insulin_resistance", weight: 3 },
    ],
    max_possible_score: 32,
    food_sources: null,
    sex: "female",
    note: "Consult a gynecologist or endocrinologist for evaluation.",
  },
  {
    target: "menopause_perimenopause_pattern",
    category: "hormone",
    display_name: "Menopause / Perimenopause Pattern",
    normal_range: null,
    low_condition_name: null,
    high_condition_name: "Menopause / Perimenopause",
    confirming_lab_test:
      "FSH, estradiol levels + clinical history (age + menstrual pattern)",
    signals: [
      { type: "symptom", key: "hot_flashes", weight: 5, onset: "early" },
      { type: "symptom", key: "night_sweats", weight: 3, onset: "early" },
      { type: "symptom", key: "irregular_periods", weight: 4, onset: "early" },
      { type: "symptom", key: "mood_swings", weight: 2, onset: "early" },
      { type: "symptom", key: "insomnia", weight: 2, onset: "early" },
      { type: "symptom", key: "vaginal_dryness", weight: 3, onset: "early" },
      { type: "symptom", key: "weight_gain", weight: 2, onset: "early" },
      { type: "symptom", key: "joint_pain", weight: 2, onset: "late" },
      { type: "condition", key: "menopause", weight: 8 },
      { type: "condition", key: "perimenopause", weight: 6 },
    ],
    max_possible_score: 37,
    food_sources: null,
    sex: "female",
    note: "Consult a gynecologist. This pattern also raises calcium & vitamin D deficiency risk (post-menopausal bone-density drop) — those are cross-referenced in your nutrient results.",
  },
  {
    target: "low_testosterone_pattern",
    category: "hormone",
    display_name: "Low Testosterone Pattern",
    normal_range: { low: 300, high: 1000, unit: "ng/dL" },
    low_condition_name: "Hypogonadism (Low Testosterone)",
    high_condition_name: "Not typically clinically significant when elevated",
    confirming_lab_test: "Total + free testosterone (morning blood draw)",
    signals: [
      { type: "symptom", key: "low_libido", weight: 4, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 3, onset: "early" },
      { type: "symptom", key: "muscle_weakness", weight: 3, onset: "early" },
      { type: "symptom", key: "depression", weight: 2, onset: "early" },
      { type: "symptom", key: "mood_swings", weight: 2, onset: "early" },
      { type: "symptom", key: "weight_gain", weight: 2, onset: "early" },
      { type: "condition", key: "low_testosterone", weight: 8 },
      { type: "condition", key: "erectile_dysfunction", weight: 4 },
      { type: "demographic", key: "age_over_60", weight: 2 },
    ],
    max_possible_score: 30,
    food_sources: null,
    sex: "male",
    note: "Consult an endocrinologist or urologist for evaluation.",
  },
  {
    target: "cortisol_stress_pattern",
    category: "hormone",
    display_name: "Cortisol / Adrenal Stress Pattern",
    normal_range: { low: 5, high: 23, unit: "mcg/dL (morning serum cortisol, approx.)" },
    low_condition_name: "Adrenal insufficiency (if low)",
    high_condition_name: "Elevated cortisol / chronic stress response",
    confirming_lab_test:
      "Morning + evening serum cortisol (diurnal), or salivary cortisol / 24-hr urinary free cortisol",
    signals: [
      { type: "symptom", key: "chronic_stress", weight: 5, onset: "early" },
      // Acute stress & anxiety feed the same cortisol picture (lower-weighted than the chronic form).
      { type: "symptom", key: "stress", weight: 3, onset: "early" },
      { type: "symptom", key: "anxiety", weight: 2, onset: "early" },
      { type: "symptom", key: "insomnia", weight: 3, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "irritability", weight: 2, onset: "early" },
      { type: "symptom", key: "mood_swings", weight: 2, onset: "early" },
      { type: "symptom", key: "weight_gain", weight: 2, onset: "early" },
      { type: "symptom", key: "irregular_periods", weight: 2, onset: "early" },
      { type: "symptom", key: "high_blood_pressure", weight: 2, onset: "late" },
      { type: "symptom", key: "acne", weight: 1, onset: "early" },
      { type: "condition", key: "anxiety_disorder", weight: 3 },
    ],
    max_possible_score: 29,
    food_sources: null,
    note: "Consult a doctor or endocrinologist. Stress-related cortisol imbalance is a lower-confidence, 'possible' flag — best confirmed with a diurnal cortisol test.",
  },
  {
    target: "low_cortisol_adrenal_insufficiency_pattern",
    category: "hormone",
    display_name: "Low Cortisol / Adrenal Insufficiency Pattern",
    normal_range: { low: 5, high: 23, unit: "mcg/dL (morning serum cortisol, approx.)" },
    low_condition_name: "Adrenal insufficiency (Addison's disease if primary)",
    high_condition_name: "N/A (this flag is for LOW cortisol / adrenal insufficiency)",
    confirming_lab_test:
      "Early-morning serum cortisol + ACTH, and an ACTH (Synacthen) stimulation test",
    // Adrenal insufficiency is uncommon; damped so it stays a considered, referral-worthy
    // possibility rather than topping a list off generic fatigue.
    prevalence: 0.5,
    signals: [
      // Salt craving + patchy skin darkening (hyperpigmentation) + postural low BP are the
      // signs that distinguish LOW cortisol from the far commoner high-cortisol/stress picture.
      { type: "symptom", key: "salt_cravings", weight: 5, onset: "late" },
      { type: "symptom", key: "skin_darkening", weight: 5, onset: "late" },
      { type: "symptom", key: "low_blood_pressure", weight: 4, onset: "early" },
      { type: "symptom", key: "weight_loss", weight: 3, onset: "early" },
      { type: "symptom", key: "poor_appetite", weight: 2, onset: "early" },
      { type: "symptom", key: "nausea", weight: 2, onset: "early" },
      { type: "symptom", key: "fatigue", weight: 2, onset: "early" },
      { type: "symptom", key: "general_weakness", weight: 2, onset: "early" },
      { type: "symptom", key: "dizziness", weight: 2, onset: "early" },
      { type: "symptom", key: "low_libido", weight: 1, onset: "early" },
      // Autoimmune adrenalitis is the commonest cause of primary adrenal insufficiency.
      { type: "condition", key: "autoimmune_disorder_other", weight: 2 },
    ],
    max_possible_score: 30,
    food_sources: null,
    note: "Consult a doctor promptly. Unlike the stress/high-cortisol pattern, this flags possible adrenal insufficiency (low cortisol) — potentially serious, so it needs medical evaluation, not supplements.",
  },

  // ---------------- ORGAN FLAGS (advisory) ----------------
  {
    target: "kidney_function_flag",
    category: "organ_flag",
    display_name: "Kidney Function — Worth Checking",
    normal_range: { low: 90, high: 120, unit: "mL/min/1.73m² (eGFR, approx.)" },
    low_condition_name: "Reduced kidney function",
    high_condition_name: null,
    confirming_lab_test: "Renal function panel: creatinine, eGFR, BUN, urinalysis",
    signals: [
      { type: "symptom", key: "swelling_hands_feet", weight: 4, onset: "late" },
      { type: "symptom", key: "general_weakness", weight: 2, onset: "early" },
      { type: "symptom", key: "high_blood_pressure", weight: 3, onset: "early" },
      { type: "symptom", key: "dizziness", weight: 2, onset: "early" },
      { type: "symptom", key: "nausea", weight: 2, onset: "late" },
      { type: "condition", key: "kidney_stones", weight: 3 },
    ],
    max_possible_score: 16,
    food_sources: null,
    note: "This is a 'get checked' advisory flag, not a deficiency match.",
  },
  {
    target: "liver_function_flag",
    category: "organ_flag",
    display_name: "Liver Function — Worth Checking",
    normal_range: { low: 7, high: 56, unit: "U/L (ALT, approx.)" },
    low_condition_name: null,
    high_condition_name: "Elevated liver enzymes",
    confirming_lab_test: "Liver function test (LFT): ALT, AST, bilirubin, albumin",
    signals: [
      { type: "symptom", key: "jaundice", weight: 5, onset: "late" },
      { type: "symptom", key: "general_weakness", weight: 2, onset: "early" },
      { type: "symptom", key: "poor_appetite", weight: 2, onset: "early" },
      { type: "symptom", key: "abdominal_pain", weight: 2, onset: "early" },
      { type: "symptom", key: "itchy_skin", weight: 2, onset: "late" },
      { type: "symptom", key: "bruising", weight: 2, onset: "late" },
    ],
    max_possible_score: 15,
    food_sources: null,
    note: "This is a 'get checked' advisory flag, not a deficiency match.",
  },
];

/** Sanity check available for tests: recompute each entry's max from its signals. */
export function computeMaxScore(signals: { weight: number }[]): number {
  return signals.reduce((sum, s) => sum + s.weight, 0);
}
