"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Route } from "lucide-react";
import { findQuestionById } from "@/lib/practice";
import { isDrawing, isInvalid, textOf, toolCallsOf, type ToolCall } from "@/lib/larare/conversation";
import { openQuestions } from "@/lib/larare/lesson-list";
import type { CardAnswer, Lesson } from "@/lib/larare/lessons";
import { MAX_USER_TEXT_CHARS } from "@/lib/larare/request";
import type { LarareMessage, StudieplanInput } from "@/lib/larare/types";
import { useLesson } from "@/lib/larare/use-lesson";
import { cn } from "@/lib/utils";
import { Composer } from "./composer";
import { Drawer } from "./drawer";
import { DrawingCard } from "./drawing-card";
import { Markdown } from "./markdown";
import { PlanMap } from "./plan-map";
import { PlanDock, PlanProposal } from "./plan-proposal";
import { PracticeCard } from "./practice-card";
import { QuestionCard, SYFTE_LABEL } from "./question-card";
import { QuestionDock } from "./question-dock";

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
  const { busy, streaming, error, draft, setDraft, questions, waiting, lastIsUser, retry } = conversation;
  const [planOpen, setPlanOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  /** Följ med nedåt så länge eleven inte har rullat upp för att läsa. */
  const follow = useRef(true);


  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !visible || !follow.current) return;
    // En uppgift med lång text läses uppifrån; annars följer vi med längst ner.
    const task = el.querySelector("[data-open-question]");
    if (task && task.clientHeight > el.clientHeight) {
      el.scrollTop += task.getBoundingClientRect().top - el.getBoundingClientRect().top - 12;
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [lesson.messages.length, lesson.pending, streaming, busy, error, visible, bankReady]);

  function answerCard(callId: string, answer: CardAnswer) {
    follow.current = true;
    conversation.answerCard(callId, answer);
  }
  function sendText() {
    follow.current = true;
    conversation.sendText();
  }

  return (
    <div className={cn("min-h-0 flex-1", visible ? "flex" : "hidden")}>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-[var(--line)] px-2 lg:px-6">
          {listButton}
          <h1 className="min-w-0 flex-1 truncate font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-[var(--ink)] sm:text-xl">
            {lesson.title}
          </h1>
          <span className="hidden text-[13px] text-[var(--ink-muted)] sm:inline">{{ lektion: "Lektion", ovning: "Övning", planering: "Planering" }[lesson.mode]}</span>
          {lesson.plan ? (
            <button
              type="button"
              onClick={() => setPlanOpen(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-[var(--ink)] hover:bg-[var(--mist)] xl:hidden"
            >
              <Route className="size-4" aria-hidden />
              Plan
            </button>
          ) : null}
        </header>

        <div
          ref={scrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6"
        >
          <div className="mx-auto max-w-[46rem] space-y-5 py-6">
            {lesson.messages.map((message, index) => (
              <MessageView key={index} message={message} lesson={lesson} onOpenPlan={onOpenPlan} />
            ))}
            {busy ? (
              <div className="text-[var(--ink)]" aria-live="polite">
                {streaming ? <Markdown text={streaming} /> : <p className="text-sm text-[var(--ink-muted)]">Sherpan tänker …</p>}
              </div>
            ) : null}
            {error || (lastIsUser && !busy) ? (
              <div role="alert" className="rounded-lg border border-[var(--line-strong)] bg-card px-4 py-3 text-sm text-[var(--ink)]">
                <p>{error ?? "Sherpan hann inte svara."}</p>
                {lastIsUser && !busy ? (
                  <button
                    type="button"
                    onClick={retry}
                    className="mt-1 min-h-9 font-medium text-[var(--brand)] hover:underline"
                  >
                    Försök igen
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="shrink-0 px-2 pb-2 sm:px-6 sm:pb-3">
          <div className="mx-auto max-w-[46rem]">
            {waiting ? (
              <PendingQuestion key={questions[0].id} call={questions[0]} lesson={lesson} left={questions.length} bankReady={bankReady} hasPlan={hasPlan} onAnswer={answerCard} />
            ) : (
              <Composer
                value={draft}
                onChange={setDraft}
                onSend={sendText}
                canSend={!busy && draft.trim().length > 0}
                label="Skriv till Sherpan"
                maxLength={MAX_USER_TEXT_CHARS}
              />
            )}
            <p className="mt-1.5 flex justify-between gap-3 px-1 text-xs text-[var(--ink-muted)]">
              <span className="hidden sm:inline">Enter skickar, Skift + Enter ger ny rad</span>
              {kvar !== null ? <span>{kvar} svar kvar i dag</span> : null}
            </p>
          </div>
        </div>
      </div>

      {lesson.plan ? (
        <>
          <aside className="hidden w-60 shrink-0 overflow-y-auto border-l border-[var(--line)] xl:block">
            <PlanMap plan={lesson.plan} />
          </aside>
          <Drawer open={planOpen} onClose={() => setPlanOpen(false)} side="right" label="Plan">
            <div className="h-full overflow-y-auto">
              <PlanMap plan={lesson.plan} />
            </div>
          </Drawer>
        </>
      ) : null}
    </div>
  );
}

/** Frågan som väntar, i chattrutans plats. */
function PendingQuestion({
  call,
  lesson,
  left,
  bankReady,
  hasPlan,
  onAnswer,
}: {
  call: ToolCall;
  lesson: Lesson;
  /** Antal obesvarade frågor, den här inräknad. */
  left: number;
  bankReady: boolean;
  hasPlan: boolean;
  onAnswer: (callId: string, answer: CardAnswer) => void;
}) {
  const more = left > 1 ? ` · ${left - 1} till efter den här` : "";
  if (call.name === "stall_fraga") {
    return (
      <QuestionDock
        id={call.id}
        label={SYFTE_LABEL[call.input.syfte] + more}
        options={call.input.typ === "flerval" ? call.input.alternativ : null}
        onAnswer={(a) => onAnswer(call.id, a)}
      >
        <Markdown text={call.input.fraga} />
      </QuestionDock>
    );
  }
  if (call.name === "studieplan") return <PlanDock replaces={hasPlan} onAnswer={(a) => onAnswer(call.id, a)} />;
  const question = call.name === "ovningsfraga" ? findQuestionById(lesson.picked[call.id] ?? "") : null;
  if (!question) {
    return (
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--line-strong)] bg-card px-4 py-1.5 text-sm text-[var(--ink-soft)]">
        <p>{bankReady ? "Frågan finns inte längre i frågebanken." : "Laddar frågan …"}</p>
        {bankReady ? (
          <button
            type="button"
            onClick={() => onAnswer(call.id, { index: null, text: "", sakerhet: null })}
            className="min-h-11 font-medium text-[var(--brand)] hover:underline"
          >
            Fortsätt utan den
          </button>
        ) : null}
      </div>
    );
  }
  return (
    <QuestionDock
      id={call.id}
      label={`Övningsfråga · ${question.kind.toUpperCase()}${more}`}
      options={question.options}
      readFirst={(question.passage?.length ?? 0) > 300}
      onAnswer={(a) => onAnswer(call.id, a)}
    >
      <p className="whitespace-pre-line">{question.prompt}</p>
    </QuestionDock>
  );
}

function MessageView({
  message,
  lesson,
  onOpenPlan,
}: {
  message: LarareMessage;
  lesson: Lesson;
  onOpenPlan: () => void;
}) {
  if (message.role === "user") {
    const text = textOf(message);
    if (!text) return null; // bara verktygssvar
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-line rounded-[10px] bg-[var(--accent-soft)] px-4 py-2.5 text-[var(--ink)]">
          {text}
        </p>
      </div>
    );
  }
  if (typeof message.content === "string") return <Markdown text={message.content} />;

  return (
    <div className="space-y-4">
      {message.content.map((block, i) => {
        if (block.type === "text") return block.text.trim() ? <Markdown key={i} text={block.text} /> : null;
        if (block.type !== "tool_use") return null;
        const [call] = toolCallsOf([block]);
        if (!call || isInvalid(call)) return null;
        if (call.name === "stall_fraga") {
          const answer = lesson.answers[call.id];
          return answer ? <QuestionCard key={call.id} id={call.id} input={call.input} answer={answer} /> : null;
        }
        if (call.name === "ovningsfraga") {
          const question = findQuestionById(lesson.picked[call.id] ?? "");
          if (!question) return null;
          return (
            <PracticeCard
              key={call.id}
              question={question}
              anledning={call.input.anledning}
              answer={lesson.answers[call.id]}
            />
          );
        }
        if (call.name === "studieplan") {
          // Ett förslag med omöjliga datum gick tillbaka till Sherpan och visas inte.
          const answer = lesson.answers[call.id];
          if (!answer && !openQuestions(lesson).some((c) => c.id === call.id)) return null;
          return <PlanProposal key={call.id} plan={call.input} answer={answer} onOpenPlan={onOpenPlan} />;
        }
        if (isDrawing(call)) return <DrawingCard key={call.id} name={call.name} input={block.input} />;
        if (call.name === "spara_kunskap") {
          return (
            <p key={call.id} className="text-xs text-[var(--ink-muted)]">
              Sherpan noterade: {call.input.pastaende}
            </p>
          );
        }
        return null;
      })}
    </div>
  );
}
