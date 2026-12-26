"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { findQuestionById } from "@/lib/practice";
import { askLarare, LarareApiError } from "@/lib/larare/api";
import {
  allAnswered,
  answerText,
  isDrawing,
  isInteractive,
  isInvalid,
  textMessage,
  textOf,
  toolCallsOf,
  toolResultMessage,
  type PendingResults,
} from "@/lib/larare/conversation";
import { recordKnowledge } from "@/lib/larare/knowledge";
import type { CardAnswer, Lesson } from "@/lib/larare/lessons";
import { pickPracticeQuestion, practiceResult, recordPracticeAnswer } from "@/lib/larare/practice-pick";
import { MAX_USER_TEXT_CHARS } from "@/lib/larare/request";
import type { ContentBlock, LarareMessage } from "@/lib/larare/types";
import { DrawingCard } from "./drawing-card";
import { Markdown } from "./markdown";
import { PlanCard } from "./plan-card";
import { PracticeCard } from "./practice-card";
import { QuestionCard } from "./question-card";

/** Högst så många automatiska fortsättningar (plan, sparad kunskap) efter varandra. */
const MAX_AUTO_TURNS = 4;

function now() {
  return new Date().toISOString();
}

/** Verktygsanropen i samtalets sista meddelande, om det är lärarens. */
function lastCalls(lesson: Lesson) {
  const last = lesson.messages[lesson.messages.length - 1];
  if (!last || last.role !== "assistant" || typeof last.content === "string") return [];
  return toolCallsOf(last.content);
}

export function LessonView({
  lesson,
  onChange,
  onBack,
}: {
  lesson: Lesson;
  onChange: (lesson: Lesson) => void;
  onBack: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [kvar, setKvar] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const lessonRef = useRef(lesson);
  useEffect(() => {
    lessonRef.current = lesson;
  }, [lesson]);
  const bottomRef = useRef<HTMLDivElement>(null);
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
      if (e instanceof LarareApiError && e.kvar !== undefined) setKvar(e.kvar);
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
    setKvar(result.kvar);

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
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lesson.messages.length, streaming]);

  function answerCard(callId: string, answer: CardAnswer) {
    const current = lessonRef.current;
    const calls = lastCalls(current);
    const call = calls.find((c) => c.id === callId);
    if (!call || isInvalid(call) || busy) return;

    let result: PendingResults[string];
    if (call.name === "stall_fraga") {
      result = { content: answerText(call.input, answer) };
    } else if (call.name === "ovningsfraga") {
      const question = findQuestionById(current.picked[callId] ?? "");
      if (!question) return;
      recordPracticeAnswer(question, answer.index);
      result = practiceResult(question, answer);
    } else {
      return;
    }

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

  const waitingForCard = lastCalls(lesson).some((c) => !isInvalid(c) && isInteractive(c) && !lesson.pending[c.id]);
  const lastIsUser = lesson.messages[lesson.messages.length - 1]?.role === "user";

  function sendText() {
    const text = draft.trim();
    if (!text || busy || waitingForCard) return;
    const message = textMessage(text.slice(0, MAX_USER_TEXT_CHARS), lastCalls(lesson), lesson.pending);
    const next: Lesson = { ...lesson, messages: [...lesson.messages, message], pending: {}, updatedAt: now() };
    setDraft("");
    onChange(next);
    void run(next);
  }

  const lastAssistantIndex = lesson.messages.map((m) => m.role).lastIndexOf("assistant");

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Alla lektioner
        </button>
        {kvar !== null ? <p className="text-xs text-[var(--ink-muted)]">{kvar} svar kvar i dag</p> : null}
      </div>

      <h1 className="font-[family-name:var(--font-display)] font-semibold text-2xl tracking-tight text-[var(--ink)]">
        {lesson.title}
      </h1>

      {lesson.plan ? <PlanCard plan={lesson.plan} /> : null}

      <div className="space-y-4">
        {lesson.messages.map((message, index) => (
          <MessageView
            key={index}
            message={message}
            lesson={lesson}
            active={index === lastAssistantIndex && !busy}
            onAnswer={answerCard}
          />
        ))}
        {busy ? (
          <div className="text-[var(--ink)]" aria-live="polite">
            {streaming ? <Markdown text={streaming} /> : <p className="text-sm text-[var(--ink-muted)]">Sherpan tänker …</p>}
          </div>
        ) : null}
        <div ref={bottomRef} />
      </div>

      {error ? (
        <div role="alert" className="rounded-lg border border-[var(--line-strong)] bg-card px-4 py-3 text-sm text-[var(--ink)]">
          <p>{error}</p>
          {lastIsUser && !busy ? (
            <button
              type="button"
              onClick={() => void run(lesson)}
              className="mt-2 font-medium text-[var(--brand)] hover:underline"
            >
              Försök igen
            </button>
          ) : null}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendText();
        }}
        className="sticky bottom-20 flex items-end gap-2 rounded-[10px] border border-[var(--line)] bg-card p-2 lg:bottom-4"
      >
        <label htmlFor="larare-input" className="sr-only">
          Skriv till Sherpan
        </label>
        <textarea
          id="larare-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendText();
            }
          }}
          rows={1}
          maxLength={MAX_USER_TEXT_CHARS}
          disabled={busy || waitingForCard}
          placeholder={waitingForCard ? "Svara på frågan ovan först" : "Skriv till Sherpan"}
          className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-2 py-2.5 text-[var(--ink)] outline-none"
        />
        <button
          type="submit"
          disabled={busy || waitingForCard || !draft.trim()}
          aria-label="Skicka"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md bg-[var(--brand)] text-primary-foreground transition-colors hover:bg-[var(--brand-deep)] disabled:opacity-50"
        >
          <Send className="size-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}

function MessageView({
  message,
  lesson,
  active,
  onAnswer,
}: {
  message: LarareMessage;
  lesson: Lesson;
  active: boolean;
  onAnswer: (callId: string, answer: CardAnswer) => void;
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
          return (
            <QuestionCard
              key={call.id}
              id={call.id}
              input={call.input}
              answer={lesson.answers[call.id]}
              disabled={!active}
              onAnswer={(a) => onAnswer(call.id, a)}
            />
          );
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
              disabled={!active}
              onAnswer={(a) => onAnswer(call.id, a)}
            />
          );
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
