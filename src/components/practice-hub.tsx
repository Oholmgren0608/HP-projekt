"use client";

import Link from "next/link";
import { PRACTICE_OPTIONS } from "@/lib/practice-options";

export function PracticeHub() {
  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Header */}
      <div>
        <h1 className="mt-2 font-[family-name:var(--font-display)] font-semibold text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
          Välj delprov att öva på
        </h1>
        <p className="mt-3 max-w-2xl text-[var(--ink-muted)]">
          Välj delprov och antal frågor. Resultatet sparas.
        </p>
      </div>

      {/* Sub-tests Grid */}
      <div className="grid gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {PRACTICE_OPTIONS.map((subtest) => (
          <Link
            key={subtest.id}
            href={`/ova/${subtest.id}`}
            className="group rounded-[10px] border border-[var(--line-strong)] bg-card p-5 transition hover:border-[var(--brand)] hover:bg-[var(--accent-soft)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <h2 className="mt-2 font-[family-name:var(--font-display)] font-semibold text-lg text-[var(--ink)] group-hover:text-[var(--brand)]">
                  {subtest.title}
                </h2>
              </div>
            </div>
            <p className="mt-3 text-sm text-[var(--ink-muted)]">{subtest.description}</p>
            <div className="mt-4 inline-block rounded-md bg-[var(--brand)]/10 px-3 py-1 text-xs font-medium text-[var(--brand)]">
              Börja öva →
            </div>
          </Link>
        ))}
      </div>

      {/* Additional Resources */}
      <div className="mt-10 grid gap-5 sm:gap-6 sm:grid-cols-2">
        {/* Flashcards */}
        <Link
          href="/ova/flashcards"
          className="rounded-[10px] border border-[var(--line-strong)] bg-card p-5 transition hover:border-[var(--brand)] hover:bg-card sm:p-6"
        >
          <h2 className="mt-2 font-[family-name:var(--font-display)] font-semibold text-xl text-[var(--ink)]">
            ORD-Flashcards
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Se ordet, säg betydelsen, vänd kortet.
          </p>
          <div className="mt-4 inline-block rounded-md bg-[var(--brand)]/10 px-3 py-1 text-xs font-medium text-[var(--brand)]">
            Öppna →
          </div>
        </Link>

        {/* Reading Library */}
        <Link
          href="/bibliotek"
          className="rounded-[10px] border border-[var(--line-strong)] bg-card p-5 transition hover:border-[var(--brand)] hover:bg-card sm:p-6"
        >
          <h2 className="mt-2 font-[family-name:var(--font-display)] font-semibold text-xl text-[var(--ink)]">
            Läsbibliotek
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Läsetexter med ord och sammanfattning.
          </p>
          <div className="mt-4 inline-block rounded-md bg-[var(--brand)]/10 px-3 py-1 text-xs font-medium text-[var(--brand)]">
            Öppna →
          </div>
        </Link>
      </div>
    </div>
  );
}
