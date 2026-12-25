"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Route } from "lucide-react";
import { todayKey } from "@/lib/exam-date";
import { findQuestionById } from "@/lib/practice";
import { askLarare, LarareApiError } from "@/lib/larare/api";
import {
  allAnswered,
  answerText,
  isDrawing,
  isInvalid,
  textMessage,
  textOf,
  toolCallsOf,
  toolResultMessage,
  type PendingResults,
  type ToolCall,
} from "@/lib/larare/conversation";
import { recordKnowledge } from "@/lib/larare/knowledge";
import { lastCalls, openQuestions } from "@/lib/larare/lesson-list";
import type { CardAnswer, Lesson } from "@/lib/larare/lessons";
import { planDateError } from "@/lib/larare/plan";
import { pickPracticeQuestion, practiceResult, recordPracticeAnswer } from "@/lib/larare/practice-pick";
import { MAX_USER_TEXT_CHARS } from "@/lib/larare/request";
import type { ContentBlock, LarareMessage, StudieplanInput } from "@/lib/larare/types";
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

/** Högst så många automatiska fortsättningar (plan, sparad kunskap) efter varandra. */
const MAX_AUTO_TURNS = 4;

function now() {
  return new Date().toISOString();
}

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
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const lessonRef = useRef(lesson);
  useEffect(() => {
    lessonRef.current = lesson;
  }, [lesson]);
  const [planOpen, setPlanOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  /** Följ med nedåt så länge eleven inte har rullat upp för att läsa. */
  const follow = useRef(true);
  const started = useRef(false);

  async function run(current: Lesson, autoTurns = 0): Promise<void> {
    setBusy(true);
    setError(null);
    setStreaming("");
    let final: { content: ContentBlock[]; kvar: number } | null = null;
    try {
      await askLarare({ mode: current.mode, context: current.context, messages: current.messages }, (event) => {
        if (event.type === "text") setStreaming((s) => s + event.text);
        else if (event.type === "done") final = { content: event.content, kvar: event.kvar };
        else setError(event.message);
      });
    } catch (e) {
      setError(e instanceof LarareApiError || e instanceof Error ? e.message : "Något gick fel.");
      if (e instanceof LarareApiError && e.kvar !== undefined) onKvar(e.kvar);
      setBusy(false);
      setStreaming("");
      return;
    }
    setStreaming("");
    const result = final as { content: ContentBlock[]; kvar: number } | null;
    if (!result) {
      setBusy(false);
      return;
    }
    onKvar(result.kvar);

    const next: Lesson = {
      ...current,
      messages: [...current.messages, { role: "assistant", content: result.content }],
      picked: { ...current.picked },
      updatedAt: now(),
    };
    const calls = toolCallsOf(result.content);
    const pending: PendingResults = {};
    for (const call of calls) {
      if (isInvalid(call)) {
        pending[call.id] = { content: call.error, isError: true };
      } else if (call.name === "lektionsplan") {
        next.plan = call.input;
        pending[call.id] = { content: "Planen visas för eleven." };
      } else if (isDrawing(call)) {
        pending[call.id] = { content: "Bilden visas för eleven." };
      } else if (call.name === "spara_kunskap") {
        recordKnowledge(call.input);
        pending[call.id] = { content: "Sparat i kunskapskartan." };
      } else if (call.name === "studieplan") {
        const problem = planDateError(call.input, todayKey());
        if (problem) pending[call.id] = { content: problem, isError: true };
      } else if (call.name === "ovningsfraga") {
        const question = pickPracticeQuestion(call.input.delprov, Object.values(next.picked));
        if (question) next.picked[call.id] = question.id;
        else pending[call.id] = { content: "Det finns inga övningsfrågor för det delprovet just nu.", isError: true };
      }
    }
    next.pending = pending;

    if (calls.length > 0 && allAnswered(calls, pending) && autoTurns < MAX_AUTO_TURNS) {
      const continued: Lesson = { ...next, messages: [...next.messages, toolResultMessage(calls, pending)], pending: {} };
      onChange(continued);
      return run(continued, autoTurns + 1);
    }
    onChange(next);
    setBusy(false);
  }

  // En ny lektion har bara elevens första meddelande: starta den direkt.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const last = lesson.messages[lesson.messages.length - 1];
    if (lesson.messages.length === 1 && last?.role === "user") void run(lesson);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    const current = lessonRef.current;
    const calls = lastCalls(current);
    const call = calls.find((c) => c.id === callId);
    if (!call || isInvalid(call) || busy) return;

    let result: PendingResults[string];
    if (call.name === "stall_fraga") {
      result = { content: answerText(call.input, answer) };
    } else if (call.name === "studieplan") {
      if (answer.index === 0) onSavePlan(call.input);
      result = {
        content: answer.index === 0 ? "Eleven godkände planen och den är sparad." : `Planen är inte sparad. Eleven vill ändra: ${answer.text}`,
      };
    } else if (call.name === "ovningsfraga") {
      const question = findQuestionById(current.picked[callId] ?? "");
      if (question) {
        recordPracticeAnswer(question, answer.index);
        result = practiceResult(question, answer);
      } else {
        result = { content: "Frågan gick inte att visa. Fortsätt med en annan fråga.", isError: true };
      }
    } else {
      return;
    }

    follow.current = true;
    const pending = { ...current.pending, [callId]: result };
    const next: Lesson = { ...current, answers: { ...current.answers, [callId]: answer }, pending, updatedAt: now() };
    if (allAnswered(calls, pending)) {
      const sent: Lesson = { ...next, messages: [...next.messages, toolResultMessage(calls, pending)], pending: {} };
      onChange(sent);
      void run(sent);
    } else {
      onChange(next);
    }
  }

  const questions = openQuestions(lesson);
  const waiting = !busy && questions.length > 0;
  const lastIsUser = lesson.messages[lesson.messages.length - 1]?.role === "user";

  function sendText() {
    const text = draft.trim();
    if (!text || busy || waiting) return;
    follow.current = true;
    const message = textMessage(text.slice(0, MAX_USER_TEXT_CHARS), lastCalls(lesson), lesson.pending);
    const next: Lesson = { ...lesson, messages: [...lesson.messages, message], pending: {}, updatedAt: now() };
    setDraft("");
    onChange(next);
    void run(next);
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
                    onClick={() => void run(lesson)}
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
