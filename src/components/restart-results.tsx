"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { formatDateLong, todayKey } from "@/lib/exam-date";
import { loadPlan } from "@/lib/larare/plan-store";
import { onEvent, onOtherTabWrite } from "@/lib/platform";
import { HISTORY_EVENT, loadCountedHistory, PROGNOSIS_MIN_KIND_QUESTIONS } from "@/lib/progress-history";
import { canUndo, RESTART_KEY, type Restart, type RestartScope } from "@/lib/restart";
import { currentBreak, declineRestart, restartResults, undoRestartResults } from "@/lib/restart-results";
import { loadRestart, RESTART_EVENT } from "@/lib/restart-store";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

const SCOPES: { id: RestartScope; label: string }[] = [
  { id: "allt", label: "Allt" },
  { id: "kvant", label: "Bara kvant" },
  { id: "verbal", label: "Bara verbalt" },
];

const day = (iso: string) => formatDateLong(todayKey(new Date(iso)));

/** "Allt räknas från 27 december 2026", eller null när ingen omstart gäller. */
export function restartLine(restart: Restart): string | null {
  const [kvant, verbal] = [restart.kvant.fran, restart.verbal.fran];
  if (kvant && kvant === verbal) return `Resultaten räknas från ${day(kvant)}.`;
  const parts = [kvant ? `kvant från ${day(kvant)}` : null, verbal ? `verbalt från ${day(verbal)}` : null].filter(Boolean);
  return parts.length > 0 ? `Resultaten räknas så här: ${parts.join(" och ")}.` : null;
}

export function useRestart(): Restart {
  const [restart, setRestart] = useState(loadRestart);
  useEffect(() => {
    const refresh = () => setRestart(loadRestart());
    const stop = [
      onEvent(RESTART_EVENT, refresh),
      onOtherTabWrite((key) => {
        if (key === null || key === RESTART_KEY) refresh();
      }),
    ];
    return () => stop.forEach((fn) => fn());
  }, []);
  return restart;
}

/** Rutan där eleven väljer vad som ska börja om. Monteras när den öppnas. */
function RestartDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [scope, setScope] = useState<RestartScope>("allt");
  const [cards, setCards] = useState(false);
  const [state, setState] = useState<"val" | "arbetar" | "klart">("val");
  const [hasPlan] = useState(() => loadPlan() !== null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  async function confirm() {
    setState("arbetar");
    await restartResults(scope, cards);
    setState("klart");
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="omstart-rubrik"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-[22px] border-2 border-[var(--line)] bg-card p-0 text-left text-[var(--ink)] backdrop:bg-black/40"
    >
      <div className="p-5 sm:p-6">
        <h2 id="omstart-rubrik" className="text-xl font-semibold">
          {state === "klart" ? "Klart, nu börjar du om" : "Börja om mätningen"}
        </h2>
        {state === "klart" ? (
          <>
            <p role="status" className="mt-2 text-[var(--ink-soft)]">
              Svara på minst {PROGNOSIS_MIN_KIND_QUESTIONS} frågor i ett delprov så får du en ny prognos. Du kan ångra under Poäng.
            </p>
            <p className="mt-3 text-[var(--ink-soft)]">
              Prioriteringarna per delprov bygger på resultatet du har matat in. Har du ett nyare?{" "}
              <Link href="/resultat" onClick={() => ref.current?.close()} className="font-semibold text-[var(--brand)] hover:underline">
                Uppdatera det
              </Link>
              .
              {hasPlan ? (
                <>
                  {" "}
                  Be också{" "}
                  <Link href="/larare" className="font-semibold text-[var(--brand)] hover:underline">
                    Sherpan
                  </Link>{" "}
                  se över din studieplan.
                </>
              ) : null}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/ova" className="fjall-btn fjall-btn-primary">
                Börja öva
              </Link>
              <button type="button" onClick={() => ref.current?.close()} className="fjall-btn">
                Stäng
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-[var(--ink-soft)]">
              Prognosen och Sherpan räknar bara det du gör från och med nu. Inget raderas, så du kan ångra dig.
            </p>
            <fieldset className="mt-5">
              <legend className="font-semibold">Gäller</legend>
              <div className="mt-2 grid grid-cols-1 gap-2 min-[400px]:grid-cols-3">
                {SCOPES.map((s) => (
                  <label
                    key={s.id}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border-2 px-2 text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--ring)]",
                      scope === s.id
                        ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--brand)]"
                        : "border-[var(--line-strong)] hover:border-[var(--ink-soft)]",
                    )}
                  >
                    <input type="radio" name="omstart" className="sr-only" checked={scope === s.id} onChange={() => setScope(s.id)} />
                    {s.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3">
              <input type="checkbox" checked={cards} onChange={(e) => setCards(e.target.checked)} className="mt-1 size-4 accent-[var(--brand)]" />
              <span>
                <span className="block font-semibold">Göm också felkorten</span>
                <span className="block text-sm text-[var(--ink-muted)]">Frågor du har missat, som visas i Dagens repetition.</span>
              </span>
            </label>
            <p className="mt-4 rounded-lg bg-[var(--mist)] px-4 py-3 text-sm text-[var(--ink-soft)]">
              Det här behåller du: XP, streak, dueller, flashcards, ditt inmatade HP-resultat och vilka frågor du har sett.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => void confirm()} disabled={state === "arbetar"} className="fjall-btn fjall-btn-primary">
                Börja om
              </button>
              <button type="button" onClick={() => ref.current?.close()} className="fjall-btn">
                Avbryt
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

/** På sidan Poäng: börja om, eller se från när resultaten räknas och ångra. */
export function RestartCard() {
  const restart = useRestart();
  const mounted = useHydrated();
  const [open, setOpen] = useState(false);
  const [practised, setPractised] = useState(false);
  useEffect(() => {
    const refresh = () => setPractised(loadCountedHistory().some((e) => e.type === "quiz"));
    refresh();
    return onEvent(HISTORY_EVENT, refresh);
  }, []);
  const line = restartLine(restart);
  // Rutan ligger kvar när sista resultatet har nollställts, så att bekräftelsen syns.
  if (!mounted || (!practised && !line && !open)) return null;

  return (
    <section className="kort flex flex-wrap items-center gap-x-6 gap-y-4 p-5 sm:p-6">
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="text-lg font-semibold text-[var(--ink)]">Har du blivit bättre på annat håll?</h2>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          {line ?? "Börja om mätningen, så drar gamla resultat inte ner prognosen eller Sherpans bild av vad du kan."}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        {canUndo(restart) ? (
          <button type="button" onClick={undoRestartResults} className="fjall-btn fjall-btn-sm">
            Ångra omstarten
          </button>
        ) : null}
        {practised ? (
          <button type="button" onClick={() => setOpen(true)} className="fjall-btn fjall-btn-sm">
            <RotateCcw className="size-4" aria-hidden />
            Börja om mätningen
          </button>
        ) : null}
      </div>
      {open ? <RestartDialog onClose={() => setOpen(false)} /> : null}
    </section>
  );
}

/** På startsidan efter ett långt uppehåll. */
export function WelcomeBack() {
  const [pause, setPause] = useState(currentBreak);
  const [open, setOpen] = useState(false);
  if (!pause) return null;
  const { days, since } = pause;

  return (
    <section aria-labelledby="valkommen" className="kort p-5 sm:p-6">
      <h2 id="valkommen" className="text-xl font-semibold text-[var(--ink)]">
        Välkommen tillbaka!
      </h2>
      <p className="mt-1 text-[var(--ink-soft)]">
        Du övade senast för {days} dagar sedan. Har du pluggat på annat håll sedan dess kan du börja om mätningen, så att gamla resultat
        inte drar ner din prognos.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => setOpen(true)} className="fjall-btn fjall-btn-sm">
          Börja om mätningen
        </button>
        <button
          type="button"
          onClick={() => {
            declineRestart(since);
            setPause(null);
          }}
          className="fjall-btn fjall-btn-sm"
        >
          Nej, fortsätt som förut
        </button>
      </div>
      {open ? (
        <RestartDialog
          onClose={() => {
            setOpen(false);
            setPause(currentBreak());
          }}
        />
      ) : null}
    </section>
  );
}
