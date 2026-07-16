// lib/encoding.ts
// The entire report payload is compressed and carried in the results URL — no database.
// lz-string's URI-safe variant keeps the string valid in a query param without extra escaping.

import LZString from "lz-string";
import type { EncodedReport } from "./types";

/** Compress a report into a URL-safe string for `/results?d=...`. */
export function encodeReport(report: EncodedReport): string {
  const json = JSON.stringify(report);
  return LZString.compressToEncodedURIComponent(json);
}

/** Decode a report from the `d` query param. Returns null on any malformed input. */
export function decodeReport(encoded: string): EncodedReport | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const parsed = JSON.parse(json) as unknown;
    if (!isEncodedReport(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Structural guard so a hand-tampered URL can't crash the results page. */
function isEncodedReport(v: unknown): v is EncodedReport {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.input_snapshot === "object" &&
    r.input_snapshot !== null &&
    Array.isArray(r.results) &&
    typeof r.kb_version === "number"
  );
}
