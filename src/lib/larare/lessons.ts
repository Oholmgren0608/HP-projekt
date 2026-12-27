import { loadJson, saveJson } from "@/lib/storage";
import type { LarareMessage, LarareMode, LektionsplanInput } from "./types";

/**
 * Sparade lektioner. Stannar på enheten (för stora för synken) och rensas vid
 * utloggning som andra lokala nycklar.
 */
export const LESSONS_KEY = "hp-lift-larare-lektioner-v1";
export const MAX_SAVED_LESSONS = 20;

export type Lesson = {
  id: string;
  mode: LarareMode;
  title: string;
  /** Underlaget som skickades när lektionen började; samma under hela lektionen så att cachen träffar. */
  context: string;
  messages: LarareMessage[];
  plan: LektionsplanInput | null;
  /** Passet i studieplanen som lektionen startades från. */
  passId?: string;
  /** Elevens svar på frågekort, per verktygsanrop (för att visa korten som besvarade). */
  answers: Record<string, CardAnswer>;
  /** Frågor där eleven bad om en ledtråd. De går att svara på efteråt. */
  hjalp?: Record<string, true>;
  /** Vilken bankfråga varje ovningsfraga visade. */
  picked: Record<string, string>;
  /** Resultat som väntar på att skickas tillsammans med elevens svar. */
  pending: Record<string, { content: string; isError?: boolean; figur?: string }>;
  createdAt: string;
  updatedAt: string;
};

/** Högsta längd på ett svar eller en tanke i frågerutan. */
export const MAX_THOUGHT_CHARS = 2000;

export type CardAnswer = {
  /** Valt alternativ vid flerval, annars null. */
  index: number | null;
  /** Fritextsvaret, eller alternativets text. */
  text: string;
  /** 0–100, eller null för "vet inte". */
  sakerhet: number | null;
  /** Hur eleven tänkte, om hen skrev det bredvid sitt svar. */
  tanke?: string;
};

function isLesson(v: unknown): v is Lesson {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    (o.mode === "lektion" || o.mode === "ovning" || o.mode === "planering") &&
    typeof o.title === "string" &&
    typeof o.context === "string" &&
    Array.isArray(o.messages) &&
    typeof o.updatedAt === "string"
  );
}

export function loadLessons(): Lesson[] {
  const raw = loadJson<unknown>(LESSONS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isLesson)
    .map((l) => ({ ...l, answers: l.answers ?? {}, picked: l.picked ?? {}, pending: l.pending ?? {} }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Sparar eller ersätter en lektion; de äldsta faller bort efter MAX_SAVED_LESSONS. */
export function upsertLesson(lessons: Lesson[], lesson: Lesson): Lesson[] {
  return [lesson, ...lessons.filter((l) => l.id !== lesson.id)]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_SAVED_LESSONS);
}

export function saveLesson(lesson: Lesson): Lesson[] {
  const next = upsertLesson(loadLessons(), lesson);
  saveJson(LESSONS_KEY, next);
  return next;
}

export function deleteLesson(id: string): Lesson[] {
  const next = loadLessons().filter((l) => l.id !== id);
  saveJson(LESSONS_KEY, next);
  return next;
}
