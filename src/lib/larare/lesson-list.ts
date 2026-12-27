import { isInteractive, isInvalid, toolCallsOf, type ToolCall } from "./conversation";
import type { Lesson } from "./lessons";

/** Lektionslistan bredvid chatten: vilka frågor som väntar, filter och tider. */
export type LessonFilter = "alla" | "lektion" | "ovning";

/** Verktygsanropen i samtalets sista meddelande, om det är Sherpans. */
export function lastCalls(lesson: Pick<Lesson, "messages">) {
  const last = lesson.messages[lesson.messages.length - 1];
  if (!last || last.role !== "assistant" || typeof last.content === "string") return [];
  return toolCallsOf(last.content);
}

/** Frågorna som eleven ska svara på innan samtalet kan fortsätta, i ordning. */
export function openQuestions(lesson: Pick<Lesson, "messages" | "pending">): ToolCall[] {
  return lastCalls(lesson).filter((c): c is ToolCall => !isInvalid(c) && isInteractive(c) && !lesson.pending[c.id]);
}

/** Frågan som eleven fick en ledtråd till och ännu inte har svarat på, om Sherpan inte har gått vidare. */
export function helpedQuestion(lesson: Pick<Lesson, "messages" | "answers" | "hjalp">): ToolCall | null {
  // Väntar eleven på Sherpan går det inte att skicka ett meddelande till.
  if (lesson.messages[lesson.messages.length - 1]?.role === "user") return null;
  for (let i = lesson.messages.length - 1; i >= 0; i--) {
    const { role, content } = lesson.messages[i];
    if (role !== "assistant" || typeof content === "string") continue;
    const questions = toolCallsOf(content).filter((c): c is ToolCall => !isInvalid(c) && isInteractive(c));
    if (questions.length > 0) return questions.find((c) => lesson.hjalp?.[c.id] && !lesson.answers[c.id]) ?? null;
  }
  return null;
}

/** Lektionen står stilla tills eleven svarar. */
export function awaitsAnswer(lesson: Pick<Lesson, "messages" | "pending" | "answers" | "hjalp">): boolean {
  return openQuestions(lesson).length > 0 || helpedQuestion(lesson) !== null;
}

const fold = (s: string) => s.toLocaleLowerCase("sv-SE").trim();

export function filterLessons(lessons: Lesson[], filter: LessonFilter, search: string): Lesson[] {
  const needle = fold(search);
  return lessons.filter((l) => (filter === "alla" || l.mode === filter) && fold(l.title).includes(needle));
}

export function lessonAge(iso: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000);
  if (!(minutes >= 1)) return "nyss";
  if (minutes < 60) return `${minutes} min sedan`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h sedan`;
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? "1 dag sedan" : `${days} dagar sedan`;
  return new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
}
