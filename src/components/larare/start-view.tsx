"use client";

import { useState } from "react";
import { LARARE_DELPROV, type LarareDelprov, type LarareMode } from "@/lib/larare/types";
import { SUBTEST_BY_ID } from "@/lib/subtests";
import { cn } from "@/lib/utils";
import { Composer } from "./composer";

const MODES: { id: LarareMode; label: string }[] = [
  { id: "lektion", label: "Lära" },
  { id: "ovning", label: "Öva" },
  { id: "planering", label: "Planera" },
];

const TEXTS: Record<LarareMode, { title: string; example: string }> = {
  lektion: { title: "Vad vill du lära dig?", example: "Till exempel: räta linjens ekvation" },
  ovning: { title: "Vad vill du öva på?", example: "Till exempel: bara procentuppgifter" },
  planering: { title: "Hur vill du plugga?", example: "Till exempel: tre dagar i veckan, 45 minuter" },
};

/** Ny lektion: en chattruta med Lära/Öva/Planera och delprov under. */
export function StartView({
  mode,
  onMode,
  ready,
  onStart,
}: {
  mode: LarareMode;
  onMode: (mode: LarareMode) => void;
  /** Frågebanken är laddad. */
  ready: boolean;
  onStart: (mode: LarareMode, delprov: LarareDelprov | null, topic: string) => void;
}) {
  const [delprov, setDelprov] = useState<LarareDelprov | null>(null);
  const [topic, setTopic] = useState("");

  return (
    <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 sm:px-6">
      <div className="mx-auto flex min-h-0 w-full max-w-[46rem] flex-1 flex-col justify-center overflow-y-auto py-6 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {TEXTS[mode].title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[var(--ink-soft)]">
          {mode === "planering"
            ? "Sherpan, din AI-lärare, gör en studieplan utifrån dina resultat och den tid du har. Du godkänner planen innan den sparas."
            : "Sherpan är din AI-lärare. Den tar först reda på vad du redan kan och går sedan ett steg i taget. Skriv vad du vill, eller skicka tomt så föreslår Sherpan något."}
        </p>
      </div>
      <div className="mx-auto w-full max-w-[46rem]">
        <Composer
          value={topic}
          onChange={setTopic}
          onSend={() => onStart(mode, mode === "planering" ? null : delprov, topic.trim())}
          canSend={ready}
          label={TEXTS[mode].example}
          sendLabel={ready ? "Starta" : "Laddar frågebanken"}
          maxLength={500}
        >
          <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-2">
            <div role="group" aria-label="Lära, öva eller planera" className="flex rounded-md border border-[var(--line-strong)] p-0.5">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id}
                  onClick={() => onMode(m.id)}
                  className={cn(
                    "min-h-9 rounded px-4 text-sm font-medium",
                    mode === m.id ? "bg-[var(--accent-soft)] text-[var(--brand)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Delprov (valfritt)" className={cn("flex-wrap gap-1", mode === "planering" ? "hidden" : "flex")}>
              {LARARE_DELPROV.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={delprov === id}
                  onClick={() => setDelprov(delprov === id ? null : id)}
                  className={cn(
                    "min-h-9 rounded-md border px-2.5 text-[13px] font-medium",
                    delprov === id
                      ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--brand)]"
                      : "border-transparent text-[var(--ink-muted)] hover:bg-[var(--mist)] hover:text-[var(--ink)]",
                  )}
                >
                  {SUBTEST_BY_ID[id].short}
                </button>
              ))}
            </div>
          </div>
        </Composer>
      </div>
    </div>
  );
}
