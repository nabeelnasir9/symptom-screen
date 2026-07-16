"use client";

import { useState } from "react";
import Link from "next/link";
import { IconCheck, IconDownload, IconLink, IconRefresh } from "./Icons";

export function ResultsActions({ encoded }: { encoded: string }) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (e.g. insecure context) — select fallback would go here.
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href={`/api/reports/${encodeURIComponent(encoded)}/pdf`}
        className="btn btn-primary"
      >
        <IconDownload width={18} height={18} />
        Download PDF
      </a>
      <button type="button" className="btn btn-ghost" onClick={copyLink}>
        {copied ? (
          <>
            <IconCheck width={18} height={18} className="text-[var(--brand)]" />
            Link copied
          </>
        ) : (
          <>
            <IconLink width={18} height={18} />
            Copy shareable link
          </>
        )}
      </button>
      <Link href="/screen" className="btn btn-ghost">
        <IconRefresh width={18} height={18} />
        Retake
      </Link>
    </div>
  );
}
