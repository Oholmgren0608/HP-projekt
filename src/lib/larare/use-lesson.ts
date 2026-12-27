import { useEffect, useRef, useState } from "react";
import { todayKey } from "@/lib/exam-date";
import { findQuestionById } from "@/lib/practice";
import { askLarare, LarareApiError } from "./api";
import {
  allAnswered,
  answerText,
  isDrawing,
  isInvalid,
  textMessage,
  toolCallsOf,
  toolResultMessage,
  type PendingResults,
} from "./conversation";
import { recordKnowledge } from "./knowledge";
import { lastCalls, openQuestions } from "./lesson-list";
import type { CardAnswer, Lesson } from "./lessons";
import { planDateError } from "./plan";
import { pickPracticeQuestion, practiceResult, recordPracticeAnswer } from "./practice-pick";
import { MAX_USER_TEXT_CHARS } from "./request";
import type { ContentBlock, StudieplanInput } from "./types";

/** Högst så många automatiska fortsättningar (plan, sparad kunskap) efter varandra. */
const MAX_AUTO_TURNS = 4;

function now() {
  return new Date().toISOString();
}

/** Samtalet i en lektion: skickar, tar emot strömmen och svarar på verktygen. Delas av webben och iOS-appen. */
export function useLesson({
  lesson,
  onChange,
  onKvar,
  onSavePlan,
  maySend,
}: {
  lesson: Lesson;
  onChange: (lesson: Lesson) => void;
  onKvar: (kvar: number) => void;
  onSavePlan: (plan: StudieplanInput) => void;
  /** Kontrolleras före varje anrop. iOS-appen svarar nej när eleven har tagit tillbaka sitt godkännande. */
  maySend?: () => boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const lessonRef = useRef(lesson);
  useEffect(() => {
    lessonRef.current = lesson;
  }, [lesson]);
  const started = useRef(false);

  async function run(current: Lesson, autoTurns = 0): Promise<void> {
    if (maySend && !maySend()) {
      setBusy(false);
      return;
    }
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
    const message = textMessage(text.slice(0, MAX_USER_TEXT_CHARS), lastCalls(lesson), lesson.pending);
    const next: Lesson = { ...lesson, messages: [...lesson.messages, message], pending: {}, updatedAt: now() };
    setDraft("");
    onChange(next);
    void run(next);
  }

  return { busy, streaming, error, draft, setDraft, questions, waiting, lastIsUser, retry: () => void run(lesson), answerCard, sendText };
}
