// lib/pdf-document.tsx
// @react-pdf/renderer document, fed by the same decoded EncodedReport the results page uses.
// Styled to echo the on-page report: blue for nutrients, teal for hormones, amber for organ flags.

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import { CATEGORY_ORDER, groupByCategory, splitByOnset } from "./scoring";
import type { Category, EncodedReport, ScoredResult } from "./types";

// Matches the on-page palette: Refined Green ink, sage hormone, mallow advisory.
const COLORS = {
  ink: "#394541",
  sub: "#5a6763",
  line: "#e7e3de",
  nutrient: "#394541",
  nutrientBg: "#eef0ee",
  hormone: "#6b7d76",
  hormoneBg: "#eaefec",
  organ: "#b06a5e",
  organBg: "#fedee0",
  muted: "#8b938f",
};

const CATEGORY_META: Record<
  Category,
  { title: string; accent: string; bg: string }
> = {
  nutrient: { title: "Nutrient Deficiencies", accent: COLORS.nutrient, bg: COLORS.nutrientBg },
  hormone: { title: "Hormone-Linked Patterns", accent: COLORS.hormone, bg: COLORS.hormoneBg },
  organ_flag: { title: "Organ-Function Flags — Worth Checking", accent: COLORS.organ, bg: COLORS.organBg },
};

const styles = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 56, paddingHorizontal: 44, fontSize: 10, color: COLORS.ink, fontFamily: "Helvetica" },
  h1: { fontSize: 20, fontFamily: "Helvetica-Bold", color: COLORS.ink },
  tagline: { fontSize: 10, color: COLORS.sub, marginTop: 4 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 10, gap: 4 },
  metaChip: { fontSize: 8, color: COLORS.sub, backgroundColor: "#f1f5f7", paddingVertical: 3, paddingHorizontal: 6, borderRadius: 3, marginRight: 4, marginBottom: 4 },
  rule: { borderBottomWidth: 1, borderBottomColor: COLORS.line, marginVertical: 14 },
  sectionTitle: { fontSize: 13, fontFamily: "Helvetica-Bold", marginBottom: 8, marginTop: 6 },
  card: { borderWidth: 1, borderColor: COLORS.line, borderRadius: 6, padding: 12, marginBottom: 10 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardTitle: { fontSize: 12, fontFamily: "Helvetica-Bold", maxWidth: "72%" },
  scorePill: { fontSize: 10, fontFamily: "Helvetica-Bold", color: "#fff", paddingVertical: 3, paddingHorizontal: 8, borderRadius: 10 },
  label: { fontSize: 8, color: COLORS.muted, fontFamily: "Helvetica-Bold", textTransform: "uppercase", marginTop: 8, marginBottom: 2, letterSpacing: 0.5 },
  body: { fontSize: 9.5, color: COLORS.ink, lineHeight: 1.4 },
  bodySub: { fontSize: 9.5, color: COLORS.sub, lineHeight: 1.4 },
  disclaimer: { position: "absolute", bottom: 24, left: 44, right: 44, fontSize: 7.5, color: COLORS.muted, borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 8, lineHeight: 1.4 },
});

const DISCLAIMER =
  "This report provides educational screening based on self-reported symptoms. It is NOT a medical diagnosis. Please consult a licensed physician and get lab-confirmed testing before drawing any conclusions.";

function accentFor(cat: Category) {
  return CATEGORY_META[cat].accent;
}

function CardBlock({ r }: { r: ScoredResult }) {
  const { early, late } = splitByOnset(r.matched_signals);
  const conditionFlags = r.matched_signals.filter(
    (m) => m.type === "condition" || m.type === "demographic",
  );
  return (
    <View style={styles.card} wrap={false}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle}>{r.display_name}</Text>
        <Text style={[styles.scorePill, { backgroundColor: accentFor(r.category) }]}>
          {r.match_score_pct}% match
        </Text>
      </View>

      {early.length > 0 && (
        <>
          <Text style={styles.label}>Early signs matched</Text>
          <Text style={styles.body}>{early.map((m) => m.label).join(", ")}</Text>
        </>
      )}
      {late.length > 0 && (
        <>
          <Text style={styles.label}>Late / severe signs matched</Text>
          <Text style={styles.body}>{late.map((m) => m.label).join(", ")}</Text>
        </>
      )}
      {conditionFlags.length > 0 && (
        <>
          <Text style={styles.label}>Risk factors matched</Text>
          <Text style={styles.bodySub}>{conditionFlags.map((m) => m.label).join(", ")}</Text>
        </>
      )}

      {r.normal_range && (
        <>
          <Text style={styles.label}>Normal lab range</Text>
          <Text style={styles.bodySub}>
            {r.normal_range.low}–{r.normal_range.high} {r.normal_range.unit}
            {r.low_condition_name ? `  ·  Low is called: ${r.low_condition_name}` : ""}
          </Text>
        </>
      )}

      <Text style={styles.label}>Confirming lab test to ask for</Text>
      <Text style={styles.body}>{r.confirming_lab_test}</Text>

      {r.food_sources ? (
        <>
          <Text style={styles.label}>Food sources</Text>
          <Text style={styles.bodySub}>{r.food_sources.join(", ")}</Text>
        </>
      ) : r.note ? (
        <>
          <Text style={styles.label}>Next step</Text>
          <Text style={styles.bodySub}>{r.note}</Text>
        </>
      ) : null}
    </View>
  );
}

export function ReportDocument({ report }: { report: EncodedReport }) {
  const groups = groupByCategory(report.results);
  const snap = report.input_snapshot;
  const meta: string[] = [
    `Age ${snap.age}`,
    snap.sex === "female" ? "Female" : "Male",
    `${snap.height_cm} cm`,
    `${snap.weight_kg} kg`,
  ];
  if (snap.conditions.length) meta.push(`${snap.conditions.length} condition(s)`);
  meta.push(`${snap.symptoms.length} symptom(s)`);

  return (
    <Document
      title="Deficiency Screening Report"
      author="Symptom Screening Tool"
    >
      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>Deficiency Screening Report</Text>
        <Text style={styles.tagline}>
          Deficiencies and issues most statistically associated with your reported profile,
          ranked by symptom match — with the specific lab test to confirm each.
        </Text>
        <View style={styles.metaRow}>
          {meta.map((m, i) => (
            <Text key={i} style={styles.metaChip}>{m}</Text>
          ))}
        </View>
        <View style={styles.rule} />

        {report.results.length === 0 ? (
          <Text style={styles.body}>
            No screening matches rose above the reporting threshold based on the symptoms you
            selected. This is not a clean bill of health — if you feel unwell, please still
            consult a physician.
          </Text>
        ) : (
          CATEGORY_ORDER.map((cat) => {
            const list = groups[cat];
            if (!list.length) return null;
            return (
              <View key={cat}>
                <Text style={[styles.sectionTitle, { color: CATEGORY_META[cat].accent }]}>
                  {CATEGORY_META[cat].title}
                </Text>
                {list.map((r) => (
                  <CardBlock key={r.target} r={r} />
                ))}
              </View>
            );
          })
        )}

        <Text style={styles.disclaimer} fixed>
          {DISCLAIMER}
        </Text>
      </Page>
    </Document>
  );
}
