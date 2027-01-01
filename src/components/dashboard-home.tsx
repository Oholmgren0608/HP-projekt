"use client";

import Link from "next/link";
import { DailySrsReview } from "@/components/daily-srs-review";
import { WelcomeBack } from "@/components/restart-results";
import { useScores } from "@/components/scores-context";
import { ProgressPanel } from "@/components/progress-panel";
import { useHydrated } from "@/lib/use-hydrated";
import { useAuth } from "@/lib/supabase/auth-context";
import { nextExamInfo } from "@/lib/exam-date";
import { formatNorm } from "@/lib/hp-scores";
import { Goat } from "@/components/fjall/goat";
import { HeroLandscape } from "@/components/fjall/landscape";
import { SummitTrail } from "@/components/fjall/summit-trail";
import { sectionShort } from "@/lib/subtests";
import { XpBar } from "@/components/gamification/xp-bar";
import { StreakCard } from "@/components/gamification/streak-card";
import { DailyQuests } from "@/components/gamification/daily-quests";
import { AchievementsPanel } from "@/components/gamification/achievements-panel";

export function DashboardHome() {
  const { profile: plan, ready } = useScores();
  const mounted = useHydrated();
  const loaded = ready && mounted;
  const { user, loading: authLoading } = useAuth();
  // Utan resultat beror texten på inloggningen: platsen hålls tom tills den är läst.
  const authPending = !plan && authLoading ? " invisible" : "";
  const exam = loaded ? nextExamInfo(new Date()) : null;

  const profile = plan?.profile ?? null;
  const focusIds = plan?.focusIds ?? [];

  return (
    <div className="pb-6">
      {/* ---- Hjältebilden: fjället ritas direkt, texten när resultaten är lästa --- */}
      <section className="fjall-hero">
        <div className="fjall-hero-text">
          {loaded ? (
            <>
              <h1 className="text-balance text-4xl leading-[1.08] text-[var(--hero-ink)] sm:text-5xl xl:text-6xl">
                {plan ? "Vad vill du träna i dag?" : "Kom igång med HP Topp"}
              </h1>
              <p
                className={`mb-5 mt-3 max-w-[38ch] text-lg font-semibold leading-snug text-[var(--hero-soft)]${authPending}`}
              >
                {profile
                  ? `Ditt snitt är ${formatNorm(profile.overall)}. Öva på dina fokusdelprov eller lär dig nytt med Sherpan.`
                  : user
                    ? "Börja öva på ett delprov, eller träffa Sherpan, din AI-lärare, som lär ut och hjälper dig att planera."
                    : "Du kan öva gratis utan konto. Mata in ett tidigare resultat så ser du vad du ska lägga tid på."}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/ova" className="fjall-btn fjall-btn-primary">
                  Börja öva
                </Link>
                {plan || user ? (
                  <Link href="/larare" className={`fjall-btn${authPending}`}>
                    Träffa Sherpan
                  </Link>
                ) : (
                  <Link href="/resultat" className={`fjall-btn${authPending}`}>
                    Mata in resultat
                  </Link>
                )}
              </div>
              {exam ? (
                <p className="mt-3 w-fit max-w-[36ch] rounded-lg border-2 border-[var(--line-strong)] bg-card px-3 py-1.5 text-sm font-semibold leading-snug text-[var(--ink-soft)]">
                  {exam.countdown}.
                  {exam.registration ? (
                    <>
                      {" "}
                      {exam.registration}{" "}
                      <a
                        href="https://www.hogskoleprov.nu/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[var(--brand)] underline underline-offset-2"
                      >
                        Anmäl dig på hogskoleprov.nu
                      </a>
                    </>
                  ) : null}
                </p>
              ) : null}
            </>
          ) : null}
        </div>
        <HeroLandscape />
        <Goat className="fjall-hero-goat" />
      </section>

      <div className="relative z-[3] mx-auto -mt-14 max-w-[1080px] space-y-5 px-4 sm:px-8 lg:space-y-6">
        {loaded ? (
          <>
            <WelcomeBack />

            {/* ---- Uppdrag + streak ---------------------------------------- */}
            <section className="kort grid overflow-hidden lg:grid-cols-[1.25fr_1fr]">
              <DailyQuests className="rounded-none border-0 sm:p-7" />
              <StreakCard className="rounded-none border-0 bg-[var(--sun-field)] sm:p-7" />
            </section>

            <XpBar />

            {/* ---- Statistik ------------------------------------------------ */}
            {profile ? (
              <section className="grid gap-5 sm:grid-cols-2 lg:gap-6">
                <div className="kort p-5">
                  <p className="text-sm font-semibold text-[var(--ink-muted)]">Kvant / verbal</p>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold text-[var(--ink)]">
                    {formatNorm(profile.previousQuant)} · {formatNorm(profile.previousVerbal)}
                  </p>
                </div>
                <div className="kort p-5">
                  <p className="text-sm font-semibold text-[var(--ink-muted)]">Fokus just nu</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {focusIds.slice(0, 3).map((id) => (
                      <span
                        key={id}
                        className="rounded-lg bg-[var(--accent-soft)] px-3 py-1 text-sm font-bold text-[var(--accent-foreground)]"
                      >
                        {sectionShort(id)}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}
          </>
        ) : (
          <div className="kort h-72 animate-pulse" />
        )}

        <div id="repetition" className="scroll-mt-20">
          <DailySrsReview />
        </div>

        {loaded ? (
          <>
            <AchievementsPanel />
            <ProgressPanel compact />
          </>
        ) : null}

        <div className="pt-12">
          <SummitTrail />
        </div>
      </div>
    </div>
  );
}
