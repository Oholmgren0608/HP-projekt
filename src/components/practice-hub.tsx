"use client";

import Link from "next/link";
import { ChevronRight, Layers, Library } from "lucide-react";
import { PageTop } from "@/components/fjall/page-top";
import { useScores } from "@/components/scores-context";
import { PRACTICE_OPTIONS } from "@/lib/practice-options";
import { SUBTESTS } from "@/lib/subtests";
import { cn } from "@/lib/utils";

const TRAILS = [
  { block: "verbal", title: "Verbala delprov" },
  { block: "kvant", title: "Kvantitativa delprov" },
] as const;

const EXTRAS = [
  { href: "/ova/flashcards", title: "ORD-Flashcards", text: "Se ordet, säg betydelsen, vänd kortet.", icon: Layers },
  { href: "/bibliotek", title: "Läsbibliotek", text: "Läsetexter med ord och sammanfattning.", icon: Library },
];

const ROW = "group relative flex min-h-20 items-center gap-3 rounded-lg pr-2 transition-colors hover:bg-[var(--accent-soft)]";

/** Delproven som två leder: ett stopp per delprov, i den ordning de listas i övningsvalen. */
export function PracticeHub() {
  const { profile } = useScores();
  const focus = SUBTESTS.filter((s) => profile?.focusIds.includes(s.id)).map((s) => s.kind as string);

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageTop title="Välj delprov att öva på">Välj ett stopp på leden. Resultatet sparas.</PageTop>

      <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
        {TRAILS.map((trail) => {
          const kinds = SUBTESTS.filter((s) => s.block === trail.block).map((s) => s.kind as string);
          const stops = PRACTICE_OPTIONS.filter((o) => kinds.includes(o.id));
          return (
            <section key={trail.block} aria-labelledby={`led-${trail.block}`} className="kort p-4 sm:p-6">
              <h2 id={`led-${trail.block}`} className="px-1 text-xl font-semibold text-[var(--ink)]">
                {trail.title}
              </h2>
              <ol className="mt-2">
                {stops.map((stop, i) => (
                  <li key={stop.id} className="relative py-1">
                    {i < stops.length - 1 ? (
                      <svg viewBox="0 0 72 100" preserveAspectRatio="none" className="fjall-path" aria-hidden="true">
                        <path d={i % 2 ? "M48 0 C64 40 8 60 24 100" : "M24 0 C8 40 64 60 48 100"} />
                      </svg>
                    ) : null}
                    <Link href={`/ova/${stop.id}`} className={ROW}>
                      <span className="w-[72px] shrink-0" aria-hidden>
                        <span
                          className={cn(
                            "block size-7 rounded-full border-4 border-card bg-[var(--gold)] outline-2 outline-[var(--gold)]",
                            i % 2 ? "ml-[34px]" : "ml-[10px]",
                          )}
                        />
                      </span>
                      <span className="min-w-0 flex-1 py-2">
                        <span className="flex flex-wrap items-center gap-x-2">
                          <span className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--ink)] group-hover:text-[var(--brand)]">
                            {stop.label}
                          </span>
                          {focus.includes(stop.id) ? (
                            <span className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-[13px] font-bold text-[var(--brand)]">
                              Fokus
                            </span>
                          ) : null}
                        </span>
                        <span className="block font-semibold text-[var(--ink-soft)]">{stop.title}</span>
                        <span className="block text-sm text-[var(--ink-muted)]">{stop.description}</span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-[var(--ink-muted)] group-hover:text-[var(--brand)]" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>

      <section aria-labelledby="mer-ovning" className="kort p-4 sm:p-6">
        <h2 id="mer-ovning" className="px-1 text-xl font-semibold text-[var(--ink)]">
          Ord och läsning
        </h2>
        <div className="mt-2 grid gap-x-6 lg:grid-cols-2">
          {EXTRAS.map(({ href, title, text, icon: Icon }) => (
            <Link key={href} href={href} className={ROW}>
              <span className="grid w-[72px] shrink-0 place-items-center">
                <Icon className="size-7 text-[var(--brand)]" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 py-2">
                <span className="block font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--ink)] group-hover:text-[var(--brand)]">
                  {title}
                </span>
                <span className="block text-sm text-[var(--ink-muted)]">{text}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-[var(--ink-muted)] group-hover:text-[var(--brand)]" aria-hidden />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
