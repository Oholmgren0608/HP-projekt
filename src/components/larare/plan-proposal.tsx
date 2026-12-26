"use client";

import { useId, useState } from "react";
import { formatDateLong } from "@/lib/exam-date";
import type { CardAnswer } from "@/lib/larare/lessons";
import { formatPlanDay } from "@/lib/larare/plan";
import { MAX_THOUGHT_CHARS } from "@/lib/larare/lessons";
import type { StudieplanInput, StudieplanPass } from "@/lib/larare/types";
import { SUBTEST_BY_ID } from "@/lib/subtests";

export function passMeta(p: Pick<StudieplanPass, "delprov" | "typ" | "minuter">): string {
  return `${SUBTEST_BY_ID[p.delprov].short} · ${p.typ === "lektion" ? "Lektion" : "Övning"} · ${p.minuter} min`;
}

export function LaterList({ later }: { later: StudieplanInput["senare"] }) {
  if (later.length === 0) return null;
  return (
    <dl className="space-y-2 text-sm">
      {later.map((s, i) => (
        <div key={i}>
          <dt className="font-medium text-[var(--ink)]">{s.period}</dt>
          <dd className="text-[var(--ink-soft)]">{s.fokus}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Sherpans förslag på studieplan i samtalet (verktyget studieplan). */
export function PlanProposal({
  plan,
  answer,
  onOpenPlan,
}: {
  plan: StudieplanInput;
  answer: CardAnswer | undefined;
  onOpenPlan: () => void;
}) {
  return (
    <section aria-label="Förslag på studieplan" data-open-question={answer ? undefined : ""} className="rounded-[10px] border border-[var(--line)] bg-card p-4 sm:p-5">
      <p className="text-[13px] font-medium text-[var(--ink-muted)]">Förslag på studieplan</p>
      <p className="mt-1 font-semibold text-[var(--ink)]">{plan.mal}</p>
      <p className="mt-1 text-sm text-[var(--ink-muted)]">
        {plan.tillganglighet}
        {plan.provdatum ? ` · Prov ${formatDateLong(plan.provdatum)}` : ""}
      </p>
      <ol className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {plan.pass.map((p, i) => (
          <li key={i} className="py-2.5 sm:grid sm:grid-cols-[8.5rem_1fr] sm:gap-3">
            <p className="text-[13px] font-medium text-[var(--ink-muted)] first-letter:uppercase">{formatPlanDay(p.datum)}</p>
            <div>
              <p className="font-medium text-[var(--ink)]">{p.titel}</p>
              <p className="text-[13px] text-[var(--ink-muted)]">{passMeta(p)}</p>
              <p className="mt-0.5 text-sm text-[var(--ink-soft)]">{p.varfor}</p>
            </div>
          </li>
        ))}
      </ol>
      {plan.senare.length > 0 ? (
        <div className="mt-4">
          <LaterList later={plan.senare} />
        </div>
      ) : null}
      {answer?.index === 0 ? (
        <button
          type="button"
          onClick={onOpenPlan}
          className="mt-4 inline-flex min-h-11 items-center rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-primary-foreground hover:bg-[var(--brand-deep)]"
        >
          Öppna min plan
        </button>
      ) : answer ? (
        <p className="mt-4 whitespace-pre-line text-sm text-[var(--ink-muted)]">Du bad om en ändring: {answer.text}</p>
      ) : null}
    </section>
  );
}

/** I chattrutans plats medan förslaget väntar: godkänn, eller skriv vad som ska ändras. */
export function PlanDock({ replaces, onAnswer }: { replaces: boolean; onAnswer: (answer: CardAnswer) => void }) {
  const [text, setText] = useState("");
  const id = useId();
  const written = text.trim();
  const change = () => {
    if (written) onAnswer({ index: 1, text: written, sakerhet: null });
  };
  return (
    <section aria-label="Godkänn planen" className="rounded-[10px] border border-[var(--line-strong)] bg-card p-2 focus-within:border-[var(--brand)]">
      <label htmlFor={id} className="block px-2 pt-1 text-[13px] font-medium text-[var(--ink-muted)]">
        Vill du ändra något?
      </label>
      <textarea
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            change();
          }
        }}
        rows={1}
        maxLength={MAX_THOUGHT_CHARS}
        placeholder="Till exempel: kortare på onsdagar, mer NOG"
        className="field-sizing-content max-h-28 w-full resize-none bg-transparent px-2 py-1.5 text-[var(--ink)] outline-none"
      />
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--line)] pt-2">
        {replaces ? <p className="w-full px-2 text-[13px] sm:w-auto sm:flex-1 text-[var(--ink-muted)]">Ersätter din nuvarande plan.</p> : null}
        <button
          type="button"
          onClick={change}
          disabled={!written}
          className="min-h-11 rounded-md border border-[var(--line-strong)] px-4 text-sm font-medium text-[var(--ink)] hover:bg-[var(--mist)] disabled:opacity-50"
        >
          Be om ändring
        </button>
        <button
          type="button"
          onClick={() => onAnswer({ index: 0, text: "", sakerhet: null })}
          disabled={written.length > 0}
          className="min-h-11 rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-primary-foreground hover:bg-[var(--brand-deep)] disabled:opacity-50"
        >
          Spara planen
        </button>
      </div>
    </section>
  );
}
