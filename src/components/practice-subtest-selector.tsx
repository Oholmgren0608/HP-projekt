"use client";

import { PageTop } from "@/components/fjall/page-top";
import { useState } from "react";
import { useQuestions } from "@/lib/content/use-questions";
import type { PracticeKind } from "@/lib/practice";
import { useHydrated } from "@/lib/use-hydrated";
import {
  DEFAULT_PRACTICE_MODE,
  loadPracticeModeSettings,
  savePracticeModeSettings,
  type PracticeModeSettings,
  type RevealMode,
} from "@/lib/practice-modes";
import { chosenCount, PRACTICE_OPTIONS, questionCounts, type SubTestInfo } from "@/lib/practice-options";
import { FreePracticeSession } from "./free-practice-session";
import { OrdModeSwitch } from "./ord-mode-switch";

/** Rättningen kan visas direkt per fråga eller först när övningen är klar. */
const REVEAL_OPTIONS: { value: RevealMode; label: string }[] = [
  { value: "immediate", label: "Direkt efter varje fråga" },
  { value: "after", label: "När övningen är klar" },
];

type Props = {
  subtest: PracticeKind;
};

function getSubtestInfo(subtest: PracticeKind): SubTestInfo | null {
  return PRACTICE_OPTIONS.find((s) => s.id === subtest) ?? null;
}

export function PracticeSubtestSelector({ subtest }: Props) {
  const info = getSubtestInfo(subtest);
  const { ready, questions } = useQuestions();
  const poolSize = questions.filter((q) => q.kind === subtest).length;
  const counts = questionCounts(info?.isReading ?? false, poolSize);
  const [questionCount, setQuestionCount] = useState(10);
  const effectiveCount = chosenCount(counts, questionCount);
  const [sessionActive, setSessionActive] = useState(false);

  // Inställningarna (tid och rättning) läses efter hydrering och sparas lokalt.
  const hydrated = useHydrated();
  const [settings, setSettings] = useState<PracticeModeSettings>(DEFAULT_PRACTICE_MODE);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  if (hydrated && !settingsLoaded) {
    setSettingsLoaded(true);
    setSettings(loadPracticeModeSettings());
  }

  function updateSettings(next: PracticeModeSettings) {
    setSettings(next);
    savePracticeModeSettings(next);
  }

  const timerText = settings.timed ? "med timer" : "utan timer";

  if (!info) {
    return (
      <div className="kort p-6">
        <p className="text-[var(--ink-muted)]">Delprovet hittades inte.</p>
      </div>
    );
  }

  if (sessionActive) {
    return (
      <FreePracticeSession
        subtest={subtest}
        questionCount={effectiveCount}
        timed={settings.timed}
        reveal={settings.reveal}
        onClose={() => setSessionActive(false)}
      />
    );
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Header */}
      <PageTop title={info.title}>
          {info.description}
        </PageTop>

      {subtest === "ord" ? <OrdModeSwitch current="flerval" /> : null}

      {/* Question Count Selector */}
      <div className="kort p-6 sm:p-8">
        <div className="space-y-6">
          <div role="group" aria-labelledby="question-count-heading">
            <span
              id="question-count-heading"
              className="block text-sm font-medium text-[var(--ink)] mb-4"
            >
              Hur många frågor vill du öva på?
            </span>
            {!ready ? (
              <p role="status" className="text-sm text-[var(--ink-muted)]">
                Laddar frågor…
              </p>
            ) : (
            <div className="flex flex-wrap gap-2">
              {counts.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setQuestionCount(count)}
                  aria-pressed={effectiveCount === count}
                  className={`min-h-11 min-w-12 rounded-lg border px-4 py-2 font-medium transition ${
                    effectiveCount === count
                      ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--ink)]"
                      : "border-[var(--line-strong)] bg-card text-[var(--ink-muted)] hover:border-[var(--ink-soft)]"
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
            )}
          </div>

          <div className="rounded-lg bg-[var(--mist)] p-5">
            <p className="text-sm text-[var(--ink-soft)]">
              <span className="font-medium text-[var(--ink)]">Tips:</span> Börja med färre
              frågor om du är ny på delprovet. Du kan öva hur många gånger du vill och ditt
              resultat sparas för analys.
            </p>
          </div>

          <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-[var(--ink)]">Tid</p>
              <label className="flex cursor-pointer items-center gap-2.5">
                <span className="text-sm font-medium text-[var(--ink-muted)]">
                  {settings.timed ? "På" : "Av"}
                </span>
                <input
                  type="checkbox"
                  checked={settings.timed}
                  onChange={(e) => updateSettings({ ...settings, timed: e.target.checked })}
                  aria-label="Timer för övningen"
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className="relative h-6 w-11 rounded-full bg-[var(--line-strong)] transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-card after:shadow-soft after:transition peer-checked:bg-[var(--brand)] peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--brand)]"
                />
              </label>
            </div>

            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              {settings.timed
                ? "En timer räknar uppåt medan du svarar. Efteråt ser du snittet per fråga. Det finns ingen tidsgräns."
                : "Ingen klocka. Slå på för att se hur lång tid du tar per fråga."}
            </p>

            <div className="mt-4">
              <p className="text-sm font-medium text-[var(--ink)]">Rättning</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {REVEAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={settings.reveal === opt.value}
                    onClick={() => updateSettings({ ...settings, reveal: opt.value })}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      settings.reveal === opt.value
                        ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--ink)]"
                        : "border-[var(--line-strong)] bg-card text-[var(--ink-muted)] hover:border-[var(--ink-soft)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-4 font-[family-name:var(--font-display)] font-semibold text-lg tabular-nums text-[var(--ink)]">
              {ready
                ? `${effectiveCount} ${effectiveCount === 1 ? "fråga" : "frågor"} ${timerText}`
                : "Laddar frågor…"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSessionActive(true)}
            disabled={!ready || effectiveCount === 0}
            className="fjall-btn fjall-btn-primary"
          >
            Starta övning
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="kort p-6">
        <h2 className="font-[family-name:var(--font-display)] font-semibold text-lg text-[var(--ink)]">
          Om {info.label}
        </h2>
        <p className="mt-3 text-sm text-[var(--ink-muted)] leading-relaxed">
          {info.description} Din progress sparas automatiskt och du kan se detaljerade förklaringar
          på varje svar för att fördjupa din förståelse.
        </p>
      </div>
    </div>
  );
}
