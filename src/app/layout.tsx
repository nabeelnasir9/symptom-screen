import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";
import { IconPulse } from "@/components/Icons";

// Clean, highly-legible body sans.
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

// Warm, refined display serif for headings — suits the earthy palette.
const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
  axes: ["SOFT", "opsz"],
});

export const metadata: Metadata = {
  title: "Deficiency Screening — Symptom-Based Triage",
  description:
    "A screening tool that ranks the deficiencies and issues most statistically associated with your reported symptoms — with the exact lab test to confirm each. Not a diagnosis.",
};

function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--surface)]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
        <Link href="/" className="flex items-center gap-2.5 font-semibold text-[var(--ink)]">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--accent)] text-[var(--on-accent)] shadow-[var(--shadow-md)]">
            <IconPulse width={18} height={18} />
          </span>
          <span className="font-display text-lg tracking-tight">
            Symptom<span className="text-[var(--accent)]">Screen</span>
          </span>
        </Link>
      </div>
    </header>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="page-wash flex min-h-full flex-col">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
