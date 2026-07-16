import { Suspense } from "react";
import { ResultsView } from "@/components/ResultsView";
import { DisclaimerFooter } from "@/components/Disclaimer";

// useSearchParams requires a Suspense boundary in the App Router.
function ResultsFallback() {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-12">
      <div className="h-8 w-56 animate-pulse rounded-full bg-[var(--surface-muted)]" />
      <div className="mt-4 h-4 w-full max-w-lg animate-pulse rounded-full bg-[var(--surface-muted)]" />
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-[var(--radius)] bg-[var(--surface-muted)]" />
        ))}
      </div>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<ResultsFallback />}>
        <ResultsView />
      </Suspense>
      <DisclaimerFooter />
    </main>
  );
}
