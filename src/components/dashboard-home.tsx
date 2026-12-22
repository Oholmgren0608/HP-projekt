"use client";

import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";
import { DailySrsReview } from "@/components/daily-srs-review";
import { useScores } from "@/components/scores-context";
import { ProgressPanel } from "@/components/progress-panel";
import { useHydrated } from "@/lib/use-hydrated";
import { formatNorm } from "@/lib/hp-scores";
import { sectionShort } from "@/lib/subtests";
import { XpBar } from "@/components/gamification/xp-bar";
import { StreakCard } from "@/components/gamification/streak-card";
import { DailyQuests } from "@/components/gamification/daily-quests";
import { AchievementsPanel } from "@/components/gamification/achievements-panel";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "God natt";
  if (h < 10) return "God morgon";
  if (h < 17) return "God dag";
  return "God kväll";
}

export function DashboardHome() {
  const { profile: plan, ready } = useScores();
  const mounted = useHydrated();

  if (!ready || !mounted) {
    return (
      <div className="space-y-8 sm:space-y-10">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--mist)]" />
        <div className="h-40 animate-pulse rounded-[10px] bg-[var(--mist)]" />
        <div className="h-28 animate-pulse rounded-[10px] bg-[var(--mist)]" />
      </div>
    );
  }

  const profile = plan?.profile ?? null;
  const focusIds = plan?.focusIds ?? [];

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* ---- Hjältesektion -------------------------------------------------- */}
      <section>
        <div className="flex flex-col gap-5">
          <div>
            <p className="text-[13px] font-medium text-[var(--ink-muted)]">
              {greeting()} · Ditt HP-läge
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] font-semibold text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
              {plan ? "Vad vill du träna i dag?" : "Kom igång med HP Topp"}
            </h1>
            {profile ? (
              <p className="mt-2 max-w-xl font-medium text-[var(--ink-muted)]">
                Snitt {formatNorm(profile.overall)}. Öva på dina fokusdelprov eller lär dig nytt med läraren.
              </p>
            ) : (
              <p className="mt-2 max-w-xl font-medium text-[var(--ink-muted)]">
                Mata in dina senaste resultat så ser du vilka delprov du ska fokusera på.
              </p>
            )}
          </div>
          <XpBar />
        </div>
      </section>

      {/* ---- Onboarding för nya användare ------------------------------------ */}
      {!plan && (
        <section className="rounded-[10px] border border-[var(--line)] bg-card p-5 sm:p-6">
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-lg">
              <h2 className="font-[family-name:var(--font-display)] font-semibold text-lg">
                Ny här? Kom igång på 2 minuter
              </h2>
              <p className="mt-1 text-[var(--ink-muted)]">
                Mata in tidigare resultat eller börja med en lektion hos AI-läraren.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/larare"
                  className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-[var(--brand-deep)]"
                >
                  <GraduationCap className="size-4" aria-hidden />
                  Träffa läraren
                </Link>
                <Link
                  href="/resultat"
                  className="inline-flex min-h-11 items-center rounded-md border border-[var(--line-strong)] px-5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--mist)]"
                >
                  Mata in resultat
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ---- Uppdrag + läraren (utan resultat: streak-kortet i ledig ruta) --- */}
      <section className="grid items-stretch gap-5 lg:gap-6 lg:grid-cols-2">
        <DailyQuests />

        {plan ? <TeacherCard /> : <StreakCard />}
      </section>

      {/* ---- Streak + statistik ---------------------------------------------- */}
      {plan && profile ? (
        <section className="grid items-stretch gap-5 lg:gap-6 lg:grid-cols-[auto_1fr]">
          <div className="lg:w-72">
            <StreakCard />
          </div>
          <div className="grid gap-5 sm:gap-6 sm:grid-cols-2">
            <div className="rounded-[10px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-soft">
              <p className="text-sm font-semibold text-[var(--ink-muted)]">Kvant / verbal</p>
              <p className="mt-1 font-[family-name:var(--font-display)] font-semibold text-2xl text-[var(--ink)]">
                {formatNorm(profile.previousQuant)} · {formatNorm(profile.previousVerbal)}
              </p>
            </div>
            <div className="rounded-[10px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-soft">
              <p className="text-sm font-semibold text-[var(--ink-muted)]">Fokus just nu</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {focusIds.slice(0, 3).map((id) => (
                  <span
                    key={id}
                    className="rounded-md bg-[var(--accent-soft)] px-3 py-1 text-sm font-semibold text-[var(--accent-foreground)]"
                  >
                    {sectionShort(id)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <DailySrsReview />

      <AchievementsPanel />

      <ProgressPanel compact />
    </div>
  );
}


/** Kortet som leder till AI-läraren. */
function TeacherCard() {
  return (
    <div className="relative flex flex-col overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-soft sm:p-6">
      <p className="flex items-center gap-2 text-[13px] font-medium text-[var(--ink-muted)]">
        <GraduationCap className="size-3.5" aria-hidden />
        AI-läraren
      </p>
      <h2 className="mt-2 font-[family-name:var(--font-display)] font-semibold text-2xl text-[var(--ink)]">
        Förstå i stället för att gissa
      </h2>
      <p className="mt-2 font-medium text-[var(--ink-muted)]">
        Läraren tar reda på vad du redan kan och går sedan igenom ett moment i taget, med frågor
        längs vägen.
      </p>
      <div className="mt-auto flex flex-wrap gap-3 pt-5">
        <Link
          href="/larare"
          className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--brand)] px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-[var(--brand-deep)]"
        >
          Starta en lektion
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
