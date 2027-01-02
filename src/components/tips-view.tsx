"use client";

import { PageTop } from "@/components/fjall/page-top";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Disclosure } from "@/components/disclosure";
import { SECTION_TIPS } from "@/lib/section-tips";
import { sectionShort } from "@/lib/subtests";

export function TipsView() {
  const params = useSearchParams();
  const highlight = params.get("section")?.toUpperCase() ?? "";

  useEffect(() => {
    if (!highlight) return;
    const el = document.getElementById(highlight);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [highlight]);

  return (
    <div className="space-y-10">
      <PageTop title="Tips per delprov">
          Vad varje del testar, vanliga fel och konkreta råd.
        </PageTop>

      <nav className="flex flex-wrap gap-2" aria-label="Hoppa till delprov">
        {SECTION_TIPS.map((tip) => (
          <a
            key={tip.id}
            href={`#${tip.id}`}
            onClick={() => {
              const el = document.getElementById(tip.id);
              if (el instanceof HTMLDetailsElement) el.open = true;
            }}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
              highlight === tip.id
                ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--ink)]"
                : "border-[var(--line-strong)] bg-card text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {sectionShort(tip.id)}
          </a>
        ))}
      </nav>

      <div className="space-y-4 sm:space-y-5">
        {SECTION_TIPS.map((tip) => (
          <Disclosure
            key={tip.id}
            id={tip.id}
            title={tip.title}
            subtitle={tip.tests}
            defaultOpen={highlight === tip.id}
            className={highlight === tip.id ? "border-[var(--brand)]" : undefined}
          >
            <h3 className="text-sm font-medium text-[var(--ink-muted)]">
              Vanliga fel
            </h3>
            <ul className="mt-2 space-y-2.5">
              {tip.mistakes.map((m) => (
                <li key={m} className="flex gap-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink-muted)]" aria-hidden />
                  <span>{m}</span>
                </li>
              ))}
            </ul>

            <p className="mt-4 rounded-lg bg-[var(--mist)] px-3 py-2 text-sm text-[var(--ink)]">
              <span className="font-medium">Tempo: </span>
              {tip.tempo}
            </p>

            <h3 className="mt-5 text-sm font-medium text-[var(--ink-muted)]">
              Öva så här
            </h3>
            <ol className="mt-2 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-[var(--ink-soft)]">
              {tip.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </Disclosure>
        ))}
      </div>
    </div>
  );
}
