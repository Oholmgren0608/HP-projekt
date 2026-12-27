import { useEffect, useRef, useState } from "react";
import { todayKey } from "@/lib/exam-date";
import { findQuestionById } from "@/lib/practice";
import { askLarare, LarareApiError } from "./api";
import {
  allAnswered,
  answerText,
  cardAnswerText,
  helpText,
  isDrawing,
  isInvalid,
  textMessage,
  toolCallsOf,
  toolResultMessage,
  type PendingResults,
  type ToolCall,
} from "./conversation";
import { recordKnowledge } from "./knowledge";
import { helpedQuestion, lastCalls, openQuestions } from "./lesson-list";
import { MAX_THOUGHT_CHARS, type CardAnswer, type Lesson } from "./lessons";
import { planDateError } from "./plan";
import { lateAnswerText, pickPracticeQuestion, practiceHelp, practiceResult, recordPracticeAnswer } from "./practice-pick";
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

  /** Skickar elevens text, och resultaten som det senaste svaret väntar på. */
  function say(current: Lesson, text: string) {
    const message = textMessage(text.slice(0, MAX_USER_TEXT_CHARS), lastCalls(current), current.pending);
    const next: Lesson = { ...current, messages: [...current.messages, message], pending: {}, updatedAt: now() };
    onChange(next);
    void run(next);
  }

  /** Svaret på en fråga som eleven först fick en ledtråd till. */
  function answerAfterHelp(current: Lesson, call: ToolCall, answer: CardAnswer) {
    let text: string;
    if (call.name === "stall_fraga") {
      text = answerText(call.input, answer);
    } else {
      const question = findQuestionById(current.picked[call.id] ?? "");
      if (question) recordPracticeAnswer(question, answer.index, true);
      text = question ? lateAnswerText(question, answer) : "Frågan gick inte längre att visa. Fortsätt med en annan fråga.";
    }
    say({ ...current, answers: { ...current.answers, [call.id]: answer } }, cardAnswerText(call.id, text));
  }

  /** Eleven vill ha en ledtråd, eller frågar något om uppgiften. Frågan går att svara på efteråt. */
  function askHelp(callId: string, question = "") {
    const current = lessonRef.current;
    const calls = lastCalls(current);
    const call = calls.find((c) => c.id === callId);
    if (!call || isInvalid(call) || busy) return;
    const text = question.trim().slice(0, MAX_THOUGHT_CHARS);
    let result: PendingResults[string];
    if (call.name === "stall_fraga") {
      result = { content: helpText(text) };
    } else if (call.name === "ovningsfraga") {
      const picked = findQuestionById(current.picked[callId] ?? "");
      if (!picked) return;
      result = practiceHelp(picked, text);
    } else {
      return;
    }
    const pending: PendingResults = { ...current.pending, [callId]: result };
    for (const c of calls) pending[c.id] ??= { content: "Eleven har inte sett den här frågan än. Ställ den igen senare om den behövs." };
    const sent: Lesson = {
      ...current,
      hjalp: { ...current.hjalp, [callId]: true },
      messages: [...current.messages, toolResultMessage(calls, pending)],
      pending: {},
      updatedAt: now(),
    };
    setDraft("");
    onChange(sent);
    void run(sent);
  }

  function answerCard(callId: string, answer: CardAnswer) {
    const current = lessonRef.current;
    const late = helpedQuestion(current);
    if (late?.id === callId && !busy) return answerAfterHelp(current, late, answer);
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
  /** Frågan på skärmen: den som väntar, annars den som eleven fick en ledtråd till. */
  const helped = busy || waiting ? null : helpedQuestion(lesson);
  const open = waiting ? questions[0] : helped;
  const lastIsUser = lesson.messages[lesson.messages.length - 1]?.role === "user";

  function sendText(quick?: string) {
    const text = (quick ?? draft).trim();
    if (!text || busy || waiting || lastIsUser) return;
    if (quick === undefined) setDraft("");
    say(lesson, text);
  }

  return { busy, streaming, error, draft, setDraft, questions, waiting, open, helped: helped !== null, lastIsUser, retry: () => void run(lesson), answerCard, askHelp, sendText };
}
