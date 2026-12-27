"use client";

import { useEffect, useId, useRef, useState } from "react";
import { QuestionView } from "@/components/question-view";
import { QuizOptions } from "@/components/quiz/quiz-options";
import { CONFIDENCE } from "@/lib/larare/confidence";
import type { ToolCall } from "@/lib/larare/conversation";
import { MAX_THOUGHT_CHARS, type CardAnswer } from "@/lib/larare/lessons";
import type { StallFragaInput } from "@/lib/larare/types";
import { findQuestionById } from "@/lib/practice";
import { plainOptions } from "@/lib/question-layout";
import { Markdown } from "./markdown";

export const SYFTE_LABEL: Record<StallFragaInput["syfte"], string> = {
  gissa: "Gissa först",
  kontroll: "Kontrollfråga",
  kartlaggning: "Var står du?",
};

const link = "min-h-11 text-left text-sm font-semibold text-[var(--brand)] hover:underline";

type Answering = {
  /** Eleven har redan fått en ledtråd. */
  helped: boolean;
  onAnswer: (answer: CardAnswer) => void;
  onHelp: () => void;
};

/** Frågan på skärmen, hel i ett kort: underlag, alternativ och hur säker eleven är. */
export function OpenQuestion({
  call,
  pickedId,
  left,
  bankReady,
  ...answering
}: Answering & {
  call: Extract<ToolCall, { name: "stall_fraga" | "ovningsfraga" }>;
  /** Bankfrågan som en ovningsfraga visar. */
  pickedId: string | undefined;
  /** Antal obesvarade frågor, den här inräknad. */
  left: number;
  bankReady: boolean;
}) {
  const more = left > 1 ? ` · ${left - 1} till efter den här` : "";

  if (call.name === "stall_fraga") {
    const { syfte, fraga, typ, alternativ } = call.input;
    return (
      <Card label={SYFTE_LABEL[syfte] + more}>
        <div className="text-lg font-semibold leading-7">
          <Markdown text={fraga} />
        </div>
        {/* När Sherpan tar reda på nivån är "vet inte" ett svar i sig. */}
        <Answers id={call.id} options={typ === "flerval" ? alternativ : null} canHelp={syfte === "kontroll"} {...answering} />
      </Card>
    );
  }

  const question = findQuestionById(pickedId ?? "");
  if (!question) {
    return (
      <div className="kort flex min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-sm text-[var(--ink-soft)]">
        <p>{bankReady ? "Frågan finns inte längre i frågebanken." : "Laddar frågan …"}</p>
        {bankReady ? (
          <button type="button" onClick={() => answering.onAnswer({ index: null, text: "", sakerhet: null })} className={link}>
            Fortsätt utan den
          </button>
        ) : null}
      </div>
    );
  }
  return (
    <Card label={`Övningsfråga · ${question.kind === "las" ? "LÄS" : question.kind.toUpperCase()}${more}`} note={call.input.anledning}>
      <QuestionView question={question} stacked>
        <Answers id={question.id} options={question.options} plain={plainOptions(question.kind, question.options)} canHelp {...answering} />
      </QuestionView>
    </Card>
  );
}

function Card({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <section aria-label={label} className="kort space-y-4 p-4 sm:p-6">
      <div>
        <p className="text-sm font-semibold text-[var(--ink-muted)]">{label}</p>
        {note ? <p className="mt-0.5 text-sm text-[var(--ink-muted)]">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Först svaret, sedan hur säker man är. Det andra valet skickar svaret. */
function Answers({
  id,
  options,
  plain,
  canHelp,
  helped,
  onAnswer,
  onHelp,
}: Answering & {
  id: string;
  /** null = fritextfråga. */
  options: string[] | null;
  plain?: string[] | null;
  canHelp: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState(false);
  const field = useId();
  const confidence = useRef<HTMLDivElement>(null);
  const thought = useRef<HTMLTextAreaElement>(null);
  const written = text.trim();
  const ready = options ? selected !== null : written.length > 0;

  // Knapparna ska synas även när alternativen fyller skärmen.
  useEffect(() => {
    if (thinking) thought.current?.focus({ preventScroll: true });
    if (selected !== null) confidence.current?.scrollIntoView({ block: "nearest" });
  }, [selected, thinking]);

  function submit(sakerhet: number) {
    onAnswer({
      index: options ? selected : null,
      text: options ? (selected !== null ? options[selected] : "") : written,
      sakerhet,
      ...(options && written ? { tanke: written } : {}),
    });
  }

  return (
    <div className="space-y-4">
      {options ? <QuizOptions questionId={id} options={options} plain={plain} selected={selected} onSelect={setSelected} /> : null}
      {!options || (thinking && ready) ? (
        <div>
          <label htmlFor={field} className="text-sm font-semibold text-[var(--ink)]">
            {options ? "Så tänkte jag" : "Ditt svar"}
          </label>
          <textarea
            ref={thought}
            id={field}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={options ? 2 : 3}
            maxLength={MAX_THOUGHT_CHARS}
            className="fjall-input field-sizing-content mt-1 max-h-48 resize-none"
          />
        </div>
      ) : null}
      {ready ? (
        <div ref={confidence} role="group" aria-labelledby={`${field}-s`} className="scroll-mb-4">
          <p id={`${field}-s`} className="font-semibold text-[var(--ink)]">
            Hur säker är du?
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:gap-3">
            {CONFIDENCE.map((c) => (
              <button key={c.label} type="button" onClick={() => submit(c.value)} className="fjall-btn px-2 max-sm:text-sm">
                {c.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-x-6">
        {canHelp && !helped ? (
          <button type="button" onClick={onHelp} className={link}>
            Vet inte, hjälp mig
          </button>
        ) : (
          <button type="button" onClick={() => onAnswer({ index: null, text: "", sakerhet: null })} className={link}>
            {helped ? "Visa svaret" : "Vet inte"}
          </button>
        )}
        {options && ready && !thinking ? (
          <button type="button" onClick={() => setThinking(true)} className={link}>
            Skriv hur du tänkte
          </button>
        ) : null}
      </div>
    </div>
  );
}
