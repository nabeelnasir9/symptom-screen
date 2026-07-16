# Symptom-Based Deficiency Screening Tool

A **screening / triage tool** — not a diagnostic tool. Based on self-reported symptoms, it
ranks the deficiencies and issues most statistically associated with a user's profile, each
paired with the specific lab test to confirm it. It never states a diagnosis, never claims
accuracy percentages implying certainty, and shows a persistent medical disclaimer everywhere.

## Stack

Pure Next.js 16 (App Router), TypeScript, Tailwind v4 — **fully stateless, no database**.

- **Knowledge base** — a static, versioned TS module ([`src/lib/knowledge-base.ts`](src/lib/knowledge-base.ts)):
  16 nutrient deficiencies, 6 hormone patterns (incl. menopause/perimenopause, low-T, cortisol/stress),
  2 organ-function flags (24 targets). Sex-gated targets (low-T → male, PCOS/menopause → female)
  only surface for the relevant sex; lifestyle conditions cross-reference nutrients
  (smoking → Vitamin C, alcohol → B-vitamins, menopause → Calcium & Vitamin D).
- **Scoring** — a pure, deterministic rules engine ([`src/lib/scoring.ts`](src/lib/scoring.ts)).
  `match_score_pct = matched_weight / max_possible_score`, capped at 95% globally and 60% for
  organ flags. Runs client-side (no round-trip needed) or via `/api/screen`.
- **Reports** — the full result payload is lz-string–compressed into the results URL
  (`/results?d=...`), so shareable links are permanent and need zero storage. `kb_version` is
  embedded so old links keep rendering their original results if weights change later.
- **PDF** — `@react-pdf/renderer`, fed by the same decoded payload
  (`GET /api/reports/[encodedData]/pdf`).

## Routes

| Path | What |
|---|---|
| `/` | Landing page |
| `/screen` | 3-step form: Profile → Conditions (sex-scoped groups) → Symptoms (category-tabbed picker) |
| `/results?d=...` | Ranked result cards (nutrient / hormone / organ-flag sections) |
| `POST /api/screen` | Stateless scoring endpoint |
| `GET /api/reports/[encodedData]/pdf` | Streamed PDF report |

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build + typecheck
npm test         # scoring-engine + KB integrity regression tests (needs `npx tsx`)
```

## Before launch

The weighted matrix in `knowledge-base.ts` is built from textbook-level clinical associations
(NIH ODS fact sheets, Mayo Clinic references). **Have a doctor / nutritionist sanity-check the
weights before launch** — the single highest-leverage step for both accuracy and liability.

## Explicit non-goals (v1)

No database, no accounts, no ML/AI inference, no treatment/dosage advice, no diagnostic-accuracy
claims. ML-based scoring is a **v2** project — only viable once there's a real dataset of
lab-confirmed outcomes tied to symptom submissions (with consent). Do not attempt it prematurely.
# symptom-screen
