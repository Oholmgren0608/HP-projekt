"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { daysBetween, formatDateLong } from "@/lib/exam-date";
import { formatPlanDay, reviewReason, type PlanBasis, type PlanPass, type StudyPlan } from "@/lib/larare/plan";
import { cn } from "@/lib/utils";
import { LaterList, passMeta } from "./plan-proposal";

const primary =
  "inline-flex min-h-11 shrink-0 items-center rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-[var(--brand-deep)] disabled:opacity-50";
const secondary =
  "inline-flex min-h-11 shrink-0 items-center rounded-md border border-[var(--line-strong)] px-4 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--mist)] disabled:opacity-50";

/** "Min plan": dagens pass överst, sedan resten av planen. */
export function PlanView({
  plan,
  basis,
  today,
  ready,
  listButton,
  onAdjust,
  onKeep,
  onStart,
  onToggle,
  canResume,
}: {
  plan: StudyPlan | null;
  basis: PlanBasis;
  today: string;
  /** Frågebanken är laddad. */
  ready: boolean;
  listButton: ReactNode;
  /** Öppnar planeringen hos Sherpan, med anledningen om det finns en. */
  onAdjust: (reason?: string) => void;
  onKeep: () => void;
  onStart: (pass: PlanPass) => void;
  onToggle: (pass: PlanPass) => void;
  /** Passets lektion finns på den här enheten. */
  canResume: (pass: PlanPass) => boolean;
}) {
  const header = (
    <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-[var(--line)] px-2 lg:px-6">
      {listButton}
      <h1 className="min-w-0 flex-1 truncate font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-[var(--ink)] sm:text-xl">
        Min plan
      </h1>
      {plan ? (
        <button type="button" className={secondary} onClick={() => onAdjust()} disabled={!ready}>
          Ändra planen
        </button>
      ) : null}
    </header>
  );

  if (!plan) {
    return (
      <>
        {header}
        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
          <p className="max-w-md text-[var(--ink-soft)]">
            Du har ingen studieplan än. Sherpan gör en utifrån dina resultat och den tid du har, och du godkänner den innan
            den sparas.
          </p>
          <button type="button" className={primary} onClick={() => onAdjust()} disabled={!ready}>
            Planera med Sherpan
          </button>
        </div>
      </>
    );
  }

  const open = plan.pass.filter((p) => !p.klar);
  const done = plan.pass.filter((p) => p.klar);
  const nextDay = open[0]?.datum;
  const next = open.filter((p) => p.datum === nextDay);
  const rest = open.filter((p) => p.datum !== nextDay);
  const reason = reviewReason(plan, today, basis);
  const moved = open.filter((p) => p.flyttad).length;
  const daysLeft = plan.provdatum ? daysBetween(today, plan.provdatum) : null;
  const row = (p: PlanPass) => (
    <PassRow key={p.id} pass={p} main={p.datum === nextDay} ready={ready} resume={canResume(p)} onStart={onStart} onToggle={onToggle} />
  );

  return (
    <>
      {header}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6">
        <div className="mx-auto max-w-[46rem] space-y-8 py-6">
          <div>
            <p className="text-lg font-semibold text-[var(--ink)]">{plan.mal}</p>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              {plan.provdatum && daysLeft !== null
                ? daysLeft > 0
                  ? `${daysLeft} ${daysLeft === 1 ? "dag" : "dagar"} kvar till provet ${formatDateLong(plan.provdatum)}. `
                  : daysLeft === 0
                    ? "Provet är i dag. "
                    : `Provet var ${formatDateLong(plan.provdatum)}. `
                : ""}
              {plan.tillganglighet}
            </p>
          </div>

          {reason ? (
            <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[var(--line-strong)] bg-card px-4 py-3">
              <p className="min-w-52 flex-1 text-sm text-[var(--ink)]">
                {reason.text} {reason.slut ? "Vill du planera vidare?" : "Vill du se över planen?"}
              </p>
              {reason.slut ? null : (
                <button type="button" className={secondary} onClick={onKeep}>
                  Behåll planen
                </button>
              )}
              <button type="button" className={primary} onClick={() => onAdjust(reason.text)} disabled={!ready}>
                {reason.slut ? "Planera" : "Se över"}
              </button>
            </div>
          ) : null}

          {nextDay ? (
            <section aria-labelledby="plan-next">
              <h2 id="plan-next" className="font-semibold text-[var(--ink)]">
                {nextDay === today ? "I dag" : `Nästa pass: ${formatPlanDay(nextDay)}`}
              </h2>
              {moved > 0 ? (
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  {moved === 1 ? "Ett missat pass är framflyttat." : `${moved} missade pass är framflyttade.`}
                </p>
              ) : null}
              <ul className="mt-3 divide-y divide-[var(--line)] rounded-[10px] border border-[var(--brand)] bg-card px-3 sm:px-4">{next.map(row)}</ul>
            </section>
          ) : null}

          {rest.length > 0 ? (
            <section aria-labelledby="plan-rest">
              <h2 id="plan-rest" className="font-semibold text-[var(--ink)]">Sedan</h2>
              <div className="mt-3 space-y-4">
                {[...new Set(rest.map((p) => p.datum))].map((day) => (
                  <div key={day}>
                    <h3 className="text-[13px] font-medium text-[var(--ink-muted)] first-letter:uppercase">{formatPlanDay(day)}</h3>
                    <ul className="mt-1 divide-y divide-[var(--line)] rounded-[10px] border border-[var(--line)] bg-card px-3 sm:px-4">
                      {rest.filter((p) => p.datum === day).map(row)}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {plan.senare.length > 0 ? (
            <section aria-labelledby="plan-later">
              <h2 id="plan-later" className="mb-3 font-semibold text-[var(--ink)]">Fram till provet</h2>
              <LaterList later={plan.senare} />
            </section>
          ) : null}

          {done.length > 0 ? (
            <details>
              <summary className="min-h-11 cursor-pointer py-2.5 font-semibold text-[var(--ink)]">Gjorda pass ({done.length})</summary>
              <ul className="mt-1 divide-y divide-[var(--line)] rounded-[10px] border border-[var(--line)] bg-card px-3 sm:px-4">{done.map(row)}</ul>
            </details>
          ) : null}
        </div>
      </div>
    </>
  );
}

function PassRow({
  pass,
  main,
  ready,
  resume,
  onStart,
  onToggle,
}: {
  pass: PlanPass;
  /** Hör till nästa dag i planen och får den tydliga knappen. */
  main: boolean;
  ready: boolean;
  resume: boolean;
  onStart: (pass: PlanPass) => void;
  onToggle: (pass: PlanPass) => void;
}) {
  const done = Boolean(pass.klar);
  return (
    <li className="flex items-start gap-1 py-2.5 sm:gap-2">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`Klart: ${pass.titel}`}
        onClick={() => onToggle(pass)}
        className="-ml-1.5 inline-flex size-11 shrink-0 items-center justify-center"
      >
        <span
          className={cn(
            "inline-flex size-6 items-center justify-center rounded-md border",
            done ? "border-[var(--brand)] bg-[var(--brand)] text-primary-foreground" : "border-[var(--line-strong)]",
          )}
        >
          {done ? <Check className="size-4" aria-hidden /> : null}
        </span>
      </button>
      <div className="min-w-0 flex-1 py-0.5">
        <p className="font-medium text-[var(--ink)]">{pass.titel}</p>
        <p className="text-[13px] text-[var(--ink-muted)]">{passMeta(pass)}</p>
        {done ? null : <p className="mt-0.5 text-sm text-[var(--ink-soft)]">{pass.varfor}</p>}
      </div>
      {done && !resume ? null : (
        <button type="button" className={cn(main && !done ? primary : secondary, "px-4")} onClick={() => onStart(pass)} disabled={!resume && !ready}>
          {done ? "Visa" : resume ? "Fortsätt" : "Starta"}
        </button>
      )}
    </li>
  );
}
