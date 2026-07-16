import Link from "next/link";
import { DisclaimerFooter } from "@/components/Disclaimer";
import {
  IconArrowRight,
  IconFlask,
  IconInfo,
  IconLeaf,
  IconPulse,
  IconShield,
} from "@/components/Icons";

const STEPS = [
  {
    n: "1",
    title: "Tell us about you",
    body: "Age, sex, height and weight — plus two quick lifestyle questions. Takes under a minute.",
  },
  {
    n: "2",
    title: "Check your symptoms",
    body: "Browse by body region — the way you'd actually describe how you feel. Pick anything that fits.",
  },
  {
    n: "3",
    title: "Get a ranked shortlist",
    body: "See what's most associated with your profile, each with the exact lab test to ask your doctor for.",
  },
];

const VALUE = [
  {
    icon: IconFlask,
    title: "A test to ask for",
    body: "Every result names the specific blood test that confirms it — so you walk into your appointment knowing exactly what to request.",
  },
  {
    icon: IconInfo,
    title: "Honest confidence scores",
    body: "You get a symptom-match percentage, never a verdict. Symptoms overlap; this narrows the field, it doesn't diagnose.",
  },
  {
    icon: IconLeaf,
    title: "A constructive close",
    body: "Each nutrient card ends with food sources and clear next steps — not just a list of things that are wrong.",
  },
];

export default function LandingPage() {
  return (
    <main className="flex flex-1 flex-col">
      {/* Hero */}
      <section className="mx-auto w-full max-w-3xl px-5 pt-20 pb-16 text-center sm:pt-28">
        <div className="rise flex flex-col items-center">
          <span className="chip mb-6">
            <IconPulse width={15} height={15} className="text-[var(--accent)]" />
            Symptom-based screening
          </span>
          <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--ink)] sm:text-6xl">
            Know what to get{" "}
            <span className="text-[var(--accent)] italic">tested for</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--ink-soft)]">
            Tell us how you feel — we rank the deficiencies most associated with your
            profile and name the exact lab test for each. So you walk into your
            appointment knowing what to ask for.
          </p>

          <div className="mt-9 flex flex-col items-center gap-3">
            <Link href="/screen" className="btn btn-primary text-base">
              Start screening
              <IconArrowRight width={18} height={18} />
            </Link>
            <span className="flex items-center gap-2 text-sm text-[var(--ink-faint)]">
              <IconShield width={15} height={15} />
              No account · nothing stored · free
            </span>
          </div>
        </div>
      </section>

      {/* How it works — three quiet steps */}
      <section className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto w-full max-w-4xl px-5 py-20">
          <h2 className="text-center font-display text-3xl font-semibold tracking-tight text-[var(--ink)]">
            How it works
          </h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((s) => (
              <div key={s.n} className="flex flex-col items-center text-center">
                <div className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-[var(--accent-tint)] text-lg font-semibold text-[var(--accent)]">
                  {s.n}
                </div>
                <h3 className="text-lg font-semibold text-[var(--ink)]">
                  {s.title}
                </h3>
                <p className="mt-2 max-w-xs text-[0.92rem] leading-relaxed text-[var(--ink-soft)]">
                  {s.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why it's different — plain list, no card clutter */}
      <section className="mx-auto w-full max-w-4xl px-5 py-20">
        <div className="grid gap-x-10 gap-y-10 md:grid-cols-3">
          {VALUE.map((v) => (
            <div key={v.title}>
              <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)]">
                <v.icon width={20} height={20} />
              </div>
              <h3 className="text-base font-semibold text-[var(--ink)]">
                {v.title}
              </h3>
              <p className="mt-1.5 text-[0.9rem] leading-relaxed text-[var(--ink-soft)]">
                {v.body}
              </p>
            </div>
          ))}
        </div>

        {/* Honesty callout doubles as the closing note + CTA */}
        <div className="mt-16 flex flex-col items-center gap-5 rounded-[var(--radius)] border border-[var(--advisory-line)] bg-[var(--advisory-tint)] px-6 py-10 text-center">
          <IconShield className="text-[var(--advisory)]" width={28} height={28} />
          <p className="max-w-lg text-[0.95rem] leading-relaxed text-[var(--ink)]">
            <strong className="font-semibold">A triage tool, not a diagnosis.</strong>{" "}
            Symptoms alone can&apos;t tell conditions apart — we narrow the field and
            tell you what to confirm with your doctor. We never tell you what you have.
          </p>
          <Link href="/screen" className="btn btn-primary">
            Start your screening
            <IconArrowRight width={18} height={18} />
          </Link>
        </div>
      </section>

      <DisclaimerFooter />
    </main>
  );
}
