"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronUp } from "lucide-react";
import { cardAnswerId, isDrawing, isInvalid, textOf, toolCallsOf, type ToolCall } from "@/lib/larare/conversation";
import { openQuestions } from "@/lib/larare/lesson-list";
import type { Lesson } from "@/lib/larare/lessons";
import { MAX_USER_TEXT_CHARS } from "@/lib/larare/request";
import { lessonSteps } from "@/lib/larare/steps";
import type { LarareMessage, StudieplanInput } from "@/lib/larare/types";
import { useLesson } from "@/lib/larare/use-lesson";
import { cn } from "@/lib/utils";
import { AnsweredQuestion, AnswerStrip } from "./answered-question";
import { Composer } from "./composer";
import { Drawer } from "./drawer";
import { DrawingCard } from "./drawing-card";
import { LessonProgress } from "./lesson-progress";
import { Markdown } from "./markdown";
import { OpenQuestion } from "./open-question";
import { PlanMap } from "./plan-map";
import { PlanDock, PlanProposal } from "./plan-proposal";

const QUICK = ["Fortsätt", "Förklara enklare"];

function callsIn(messages: readonly LarareMessage[]): ToolCall[] {
  return messages.flatMap((m) => (typeof m.content === "string" ? [] : toolCallsOf(m.content))).filter((c): c is ToolCall => !isInvalid(c));
}

/** En lektion, ett steg i taget. De tidigare stegen ligger ovanför, bakom en knapp. */
export function LessonView({
  lesson,
  visible,
  bankReady,
  onChange,
  kvar,
  onKvar,
  listButton,
  hasPlan,
  onSavePlan,
  onOpenPlan,
}: {
  lesson: Lesson;
  /** Dolda lektioner ligger kvar så att ett pågående svar inte avbryts. */
  visible: boolean;
  /** Frågebanken är laddad; innan dess går bankens frågor inte att visa. */
  bankReady: boolean;
  onChange: (lesson: Lesson) => void;
  /** Svar kvar i dag, när servern har sagt det. */
  kvar: number | null;
  onKvar: (kvar: number) => void;
  listButton: ReactNode;
  /** Eleven har redan en plan, som ett nytt förslag ersätter. */
  hasPlan: boolean;
  onSavePlan: (plan: StudieplanInput) => void;
  onOpenPlan: () => void;
}) {
  const conversation = useLesson({ lesson, onChange, onKvar, onSavePlan });
  const { busy, streaming, error, draft, setDraft, questions, waiting, open, helped, lastIsUser, retry } = conversation;
  const [planOpen, setPlanOpen] = useState(false);
  /** Steget som de tidigare stegen öppnades från; ett nytt steg stänger dem. */
  const [historyAt, setHistoryAt] = useState<number | null>(null);
  /** Frågan som eleven skriver till Sherpan om i stället för att svara. */
  const [askingAbout, setAskingAbout] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);

  const steps = lessonSteps(lesson);
  const step = steps[steps.length - 1] ?? { start: 0, svar: [] };
  const showHistory = historyAt === step.start && step.start > 0;
  const question = open?.name === "stall_fraga" || open?.name === "ovningsfraga" ? open : null;
  const asking = waiting && question !== null && askingAbout === question.id;
  const answered = callsIn(lesson.messages.slice(0, step.start)).filter((c) => step.svar.includes(c.id));

  // Ett nytt steg läses uppifrån, och fokus följer med från knappen som försvann.
  const shown = useRef(step.start);
  useEffect(() => {
    if (shown.current === step.start) return;
    shown.current = step.start;
    scrollRef.current?.scrollTo({ top: 0 });
    if (visible) stepRef.current?.focus({ preventScroll: true });
  }, [step.start, visible]);

  function toggleHistory() {
    setHistoryAt(showHistory ? null : step.start);
    // Läsaren stannar i steget: de tidigare stegen fälls ut ovanför det. scrollIntoView
    // skulle rulla även sidan runt lektionen.
    requestAnimationFrame(() => {
      const [area, current] = [scrollRef.current, stepRef.current];
      if (area && current) area.scrollTop += current.getBoundingClientRect().top - area.getBoundingClientRect().top - 72;
    });
  }

  const messages = (from: number, to?: number) =>
    lesson.messages
      .slice(from, to)
      .map((message, i) => <MessageView key={from + i} message={message} lesson={lesson} onOpenPlan={onOpenPlan} />);

  return (
    <div className={cn("min-h-0 flex-1 flex-col", visible ? "flex" : "hidden")}>
      <header className="shrink-0 border-b border-[var(--line)] px-2 sm:px-6">
        <div className="mx-auto flex min-h-14 max-w-[46rem] items-center gap-2">
          {listButton}
          <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-[var(--ink)]">{lesson.title}</h1>
          <span className="shrink-0 pr-2 text-sm text-[var(--ink-muted)] sm:pr-0">AI-lärare</span>
        </div>
        {lesson.plan ? (
          <div className="mx-auto max-w-[46rem] px-2 pb-1 sm:px-0">
            <LessonProgress plan={lesson.plan} onOpen={() => setPlanOpen(true)} />
          </div>
        ) : null}
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6">
        <div className="mx-auto max-w-[46rem] py-5">
          {step.start > 0 ? (
            <button
              type="button"
              aria-expanded={showHistory}
              onClick={toggleHistory}
              className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--brand)] hover:underline"
            >
              <ChevronUp className={cn("size-4", showHistory && "rotate-180")} aria-hidden />
              {showHistory ? "Dölj tidigare steg" : "Visa tidigare steg"}
            </button>
          ) : null}
          {showHistory ? <div className="mb-8 space-y-5 border-b-2 border-[var(--line)] pb-8">{messages(0, step.start)}</div> : null}

          <div ref={stepRef} tabIndex={-1} aria-label="Det här steget" role="group" className="space-y-5 outline-none">
            {showHistory
              ? null
              : answered.map((call) =>
                  call.name === "stall_fraga" || call.name === "ovningsfraga" ? (
                    <AnswerStrip key={call.id} call={call} pickedId={lesson.picked[call.id]} answer={lesson.answers[call.id]} />
                  ) : null,
                )}
            {messages(step.start)}
            {busy ? (
              <div className="text-[17px] text-[var(--ink)]" aria-live="polite">
                {streaming ? <Markdown text={streaming} /> : <p className="text-sm text-[var(--ink-muted)]">Sherpan tänker …</p>}
              </div>
            ) : null}
            {error || (lastIsUser && !busy) ? (
              <div role="alert" className="kort px-4 py-3 text-sm text-[var(--ink)]">
                <p>{error ?? "Sherpan hann inte svara."}</p>
                {lastIsUser && !busy ? (
                  <button type="button" onClick={retry} className="mt-1 min-h-11 font-semibold text-[var(--brand)] hover:underline">
                    Försök igen
                  </button>
                ) : null}
              </div>
            ) : null}
            {question ? (
              <OpenQuestion
                key={question.id}
                call={question}
                pickedId={lesson.picked[question.id]}
                left={Math.max(1, questions.length)}
                bankReady={bankReady}
                helped={helped}
                onAnswer={(answer) => conversation.answerCard(question.id, answer)}
                onHelp={() => conversation.askHelp(question.id)}
              />
            ) : null}
          </div>
        </div>
      </div>

      <footer className="shrink-0 px-2 pb-2 sm:px-6 sm:pb-3">
        <div className="mx-auto max-w-[46rem]">
          {open?.name === "studieplan" ? (
            <PlanDock replaces={hasPlan} onAnswer={(answer) => conversation.answerCard(open.id, answer)} />
          ) : question && waiting && !asking ? null : (
            <>
              {!busy && !waiting && !helped && !lastIsUser && lesson.mode !== "planering" ? (
                <div className="mb-2 flex flex-wrap gap-2">
                  {QUICK.map((text) => (
                    <button key={text} type="button" onClick={() => conversation.sendText(text)} className="fjall-btn fjall-btn-sm">
                      {text}
                    </button>
                  ))}
                </div>
              ) : null}
              <Composer
                value={draft}
                onChange={setDraft}
                onSend={() => (asking ? conversation.askHelp(question.id, draft) : conversation.sendText())}
                canSend={!busy && !lastIsUser && draft.trim().length > 0}
                label={asking ? "Vad undrar du om uppgiften?" : "Skriv till Sherpan"}
                maxLength={MAX_USER_TEXT_CHARS}
                focus={asking}
              />
            </>
          )}
          <div className="flex min-h-8 items-center justify-between gap-3 px-1 pt-1 text-xs text-[var(--ink-muted)]">
            {question && waiting ? (
              <button
                type="button"
                onClick={() => setAskingAbout(asking ? null : question.id)}
                className="min-h-11 text-sm font-semibold text-[var(--brand)] hover:underline"
              >
                {asking ? "Tillbaka till frågan" : "Fråga Sherpan om uppgiften"}
              </button>
            ) : (
              <span>Sherpan är en AI och kan ha fel.</span>
            )}
            {kvar !== null ? <span className="shrink-0">{kvar} svar kvar i dag</span> : null}
          </div>
        </div>
      </footer>

      {lesson.plan ? (
        <Drawer open={planOpen} onClose={() => setPlanOpen(false)} side="right" label="Lektionens plan">
          <div className="h-full overflow-y-auto">
            <PlanMap plan={lesson.plan} />
          </div>
        </Drawer>
      ) : null}
    </div>
  );
}

function MessageView({ message, lesson, onOpenPlan }: { message: LarareMessage; lesson: Lesson; onOpenPlan: () => void }) {
  if (message.role === "user") {
    const text = textOf(message);
    if (!text || cardAnswerId(message)) return null; // verktygssvar och svar på kort
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-line rounded-[14px] bg-[var(--accent-soft)] px-4 py-2.5 text-[var(--ink)]">{text}</p>
      </div>
    );
  }
  if (typeof message.content === "string") {
    return (
      <div className="text-[17px]">
        <Markdown text={message.content} />
      </div>
    );
  }

  return (
    <div className="space-y-4 empty:hidden">
      {message.content.map((block, i) => {
        if (block.type === "text") {
          return block.text.trim() ? (
            <div key={i} className="text-[17px]">
              <Markdown text={block.text} />
            </div>
          ) : null;
        }
        if (block.type !== "tool_use") return null;
        const [call] = toolCallsOf([block]);
        if (!call || isInvalid(call)) return null;
        if (isDrawing(call)) return <DrawingCard key={call.id} name={call.name} input={block.input} />;
        const answer = lesson.answers[call.id];
        if (call.name === "stall_fraga" || call.name === "ovningsfraga") {
          return answer ? <AnsweredQuestion key={call.id} call={call} pickedId={lesson.picked[call.id]} answer={answer} /> : null;
        }
        if (call.name === "studieplan") {
          // Ett förslag med omöjliga datum gick tillbaka till Sherpan och visas inte.
          if (!answer && !openQuestions(lesson).some((c) => c.id === call.id)) return null;
          return <PlanProposal key={call.id} plan={call.input} answer={answer} onOpenPlan={onOpenPlan} />;
        }
        if (call.name === "spara_kunskap") {
          return (
            <p key={call.id} className="text-sm text-[var(--ink-muted)]">
              Sherpan noterade: {call.input.pastaende}
            </p>
          );
        }
        return null;
      })}
    </div>
  );
}
