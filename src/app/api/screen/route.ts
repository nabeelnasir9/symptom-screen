// POST /api/screen
// Stateless — takes a UserSubmission, returns the computed report. Pure function, no storage.
// (Kept server-side so the exact weight values aren't trivially inspectable in client JS.)

import { NextResponse } from "next/server";
import { buildReport } from "@/lib/scoring";
import type { UserSubmission } from "@/lib/types";

export const runtime = "nodejs";

function isValidSubmission(v: unknown): v is UserSubmission {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.height_cm === "number" &&
    typeof s.weight_kg === "number" &&
    typeof s.age === "number" &&
    (s.sex === "female" || s.sex === "male") &&
    typeof s.low_sun_exposure === "boolean" &&
    typeof s.heavy_menstrual_periods === "boolean" &&
    Array.isArray(s.conditions) &&
    Array.isArray(s.symptoms)
  );
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!isValidSubmission(body)) {
    return NextResponse.json(
      { error: "Malformed submission." },
      { status: 422 },
    );
  }

  const report = buildReport(body);
  return NextResponse.json(report);
}
