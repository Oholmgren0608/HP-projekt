"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Lightbulb, Target } from "lucide-react";
import type { Suggestion } from "@/lib/larare/suggestion";
import { LARARE_DELPROV, type LarareDelprov, type LarareMode } from "@/lib/larare/types";
import { SUBTEST_BY_ID } from "@/lib/subtests";
import { cn } from "@/lib/utils";
import { Composer } from "./composer";

const CHOICES = [
  { mode: "lektion", icon: Lightbulb, title: "Lär mig något", text: "Genomgång ett steg i taget" },
  { mode: "ovning", icon: Target, title: "Öva med hjälp", text: "Riktiga uppgifter med ledtrådar" },
  { mode: "planering", icon: CalendarDays, title: "Planera", text: "En studieplan för två veckor" },
] as const satisfies readonly { mode: LarareMode; icon: unknown; title: string; text: string }[];

const PLACEHOLDER: Record<LarareMode, string> = {
  lektion: "Till exempel: räta linjens ekvation",
  ovning: "Till exempel: bara procentuppgifter",
  planering: "Till exempel: tre dagar i veckan, 45 minuter",
};

/** Startsidan: ett förslag, tre val och ett fält för den som vet vad hen vill. */
export function StartView({
  suggestion,
  onFollow,
  mode,
  onMode,
  ready,
  onStart,
}: {
  suggestion: Suggestion;
  onFollow: (suggestion: Suggestion) => void;
  mode: LarareMode | null;
  onMode: (mode: LarareMode | null) => void;
  /** Frågebanken är laddad. */
  ready: boolean;
  onStart: (mode: LarareMode, delprov: LarareDelprov | null, topic: string) => void;
}) {
  const [topic, setTopic] = useState("");
  const next = useRef<HTMLDivElement>(null);
  // På mobilen hamnar nästa val annars under kanten.
  useEffect(() => {
    if (mode) next.current?.scrollIntoView({ block: "nearest" });
  }, [mode]);
  const start = (delprov: LarareDelprov | null) => onStart(mode ?? "lektion", delprov, topic.trim());

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-6">
      <div className="mx-auto max-w-[46rem] space-y-6 py-4 sm:py-10">
        <div>
          <h1 className="text-3xl font-semibold text-[var(--ink)] sm:text-4xl">Vad gör vi i dag?</h1>
          <p className="mt-2 text-[var(--ink-soft)]">Sherpan är din AI-lärare. Den går ett steg i taget och kan ha fel ibland.</p>
        </div>

        <section aria-labelledby="forslag" className="kort flex flex-wrap items-center gap-x-6 gap-y-4 border-[var(--brand)] p-5 sm:p-6">
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-sm font-semibold text-[var(--ink-muted)]">Sherpan föreslår</p>
            <h2 id="forslag" className="mt-0.5 text-xl font-semibold text-[var(--ink)]">
              {suggestion.titel}
            </h2>
            <p className="mt-1 text-[var(--ink-soft)]">{suggestion.varfor}</p>
          </div>
          <button type="button" onClick={() => onFollow(suggestion)} disabled={!ready} className="fjall-btn fjall-btn-primary max-sm:w-full">
            {suggestion.typ === "fortsatt" ? "Fortsätt" : "Börja"}
          </button>
        </section>

        <div>
          <h2 className="text-lg font-semibold text-[var(--ink)]">Eller välj själv</h2>
          <div role="group" aria-label="Välj själv" className="mt-3 grid gap-3 sm:grid-cols-3">
            {CHOICES.map(({ mode: id, icon: Icon, title, text }) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onClick={() => onMode(mode === id ? null : id)}
                className={cn(
                  "kort flex items-center gap-3 p-4 text-left transition-colors sm:flex-col sm:items-start",
                  mode === id ? "border-[var(--brand)] bg-[var(--accent-soft)]" : "hover:border-[var(--ink-soft)]",
                )}
              >
                <Icon className="size-6 shrink-0 text-[var(--brand)]" aria-hidden />
                <span>
                  <span className="block font-semibold text-[var(--ink)]">{title}</span>
                  <span className="block text-sm text-[var(--ink-soft)]">{text}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div ref={next} className="scroll-mb-4 space-y-6">
          {mode === "lektion" || mode === "ovning" ? (
            <div>
              <h2 className="font-semibold text-[var(--ink)]">Vilket delprov?</h2>
              <div role="group" aria-label="Vilket delprov?" className="mt-2 grid grid-cols-2 gap-2 min-[420px]:grid-cols-4">
                {LARARE_DELPROV.map((id) => (
                  <button key={id} type="button" onClick={() => start(id)} disabled={!ready} title={SUBTEST_BY_ID[id].name} className="fjall-btn fjall-btn-sm">
                    {SUBTEST_BY_ID[id].short}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => start(null)}
                disabled={!ready}
                className="mt-2 min-h-11 text-sm font-semibold text-[var(--brand)] hover:underline disabled:opacity-50"
              >
                Låt Sherpan välja
              </button>
            </div>
          ) : null}

          <div>
            <Composer
              value={topic}
              onChange={setTopic}
              onSend={() => start(null)}
              canSend={ready && (topic.trim().length > 0 || mode === "planering")}
              label={mode ? PLACEHOLDER[mode] : "Eller skriv vad du vill ha hjälp med"}
              sendLabel={ready ? "Starta" : "Laddar frågebanken"}
              maxLength={500}
            />
            {mode === "planering" ? (
              <p className="mt-2 px-1 text-sm text-[var(--ink-muted)]">Skriv vilka dagar du kan, eller skicka tomt så frågar Sherpan. Du godkänner planen innan den sparas.</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
