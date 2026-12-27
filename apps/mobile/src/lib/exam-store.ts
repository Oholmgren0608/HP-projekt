import { reloadGamification, recordEvent } from "@/lib/gamification/engine";
import type { ChoiceQuestion } from "@/lib/practice";
import type { ProvpassBlock } from "@/lib/practice-modes";
import { tallyAnswered } from "@/lib/quiz";
import { recordQuizOutcome } from "@/lib/quiz-outcome";
import { accountOnDevice, RECORDS_KEY, SYNCED_KEYS } from "@/lib/sync/storage-sync";
import { runAtomic } from "./journal";

/**
 * Det pågående provpasset, sparat efter varje svar så att det går att
 * fortsätta när iOS har stängt appen. Frågorna sparas i sin helhet: passet är
 * detsamma även om frågebanken har uppdaterats under tiden.
 *
 * Passet hör till ett konto (eller gästen) och visas aldrig för någon annan.
 */
export type ExamInfo = {
  id: string;
  block: ProvpassBlock;
  questions: ChoiceQuestion[];
  startedAt: number;
  /** Tiden går även när appen är stängd. */
  deadline: number;
};

export type ExamProgress = {
  id: string;
  phase: "quiz" | "review";
  index: number;
  answers: Record<string, number>;
  selected: number | null;
  finishedAt: number | null;
  timedOut: boolean;
};

export type StoredExam = { info: ExamInfo; progress: ExamProgress };

const PREFIX = "hp-topp-exam-v1";
const keysFor = (owner: string | null) => ({
  info: `${PREFIX}:${owner ?? "gast"}:info`,
  progress: `${PREFIX}:${owner ?? "gast"}:progress`,
});

function parse<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

function read(owner: string | null): StoredExam | null {
  const keys = keysFor(owner);
  const info = parse<ExamInfo>(keys.info);
  const progress = parse<ExamProgress>(keys.progress);
  return info && progress && info.id === progress.id && info.questions.length > 0 ? { info, progress } : null;
}

export function loadExam(): StoredExam | null {
  const owner = accountOnDevice();
  const own = read(owner);
  if (own || owner === null) return own;
  // Gästens övning följer med in i kontot vid inloggning, och då även passet.
  const guest = read(null);
  if (!guest) return null;
  clear(null);
  write(owner, guest);
  return guest;
}

function write(owner: string | null, exam: StoredExam): void {
  const keys = keysFor(owner);
  localStorage.setItem(keys.info, JSON.stringify(exam.info));
  localStorage.setItem(keys.progress, JSON.stringify(exam.progress));
}

function clear(owner: string | null): void {
  const keys = keysFor(owner);
  localStorage.removeItem(keys.progress);
  localStorage.removeItem(keys.info);
}

export function clearExam(): void {
  clear(accountOnDevice());
}

export function startExam(input: Omit<ExamInfo, "id" | "startedAt" | "deadline"> & { seconds: number; now: number }): StoredExam {
  const { seconds, now, ...rest } = input;
  const id = String(now);
  const exam: StoredExam = {
    info: { ...rest, id, startedAt: now, deadline: now + seconds * 1000 },
    progress: { id, phase: "quiz", index: 0, answers: {}, selected: null, finishedAt: null, timedOut: false },
  };
  clearExam();
  write(accountOnDevice(), exam);
  return exam;
}

/** Sparar svaren under passet. Ett inlämnat eller utbytt pass ändras aldrig. */
export function saveProgress(id: string, next: Pick<ExamProgress, "index" | "answers" | "selected">): void {
  const key = keysFor(accountOnDevice()).progress;
  const stored = parse<ExamProgress>(key);
  if (!stored || stored.id !== id || stored.phase !== "quiz") return;
  localStorage.setItem(key, JSON.stringify({ ...stored, ...next }));
}

/**
 * Lämnar in passet: resultatet hamnar i historiken och passet blir en
 * genomgång, i ett svep. Ett pass räknas därför exakt en gång.
 */
export function finishExam(info: ExamInfo, answers: Record<string, number>, timedOut: boolean, now: number): ExamProgress | null {
  const key = keysFor(accountOnDevice()).progress;
  const stored = parse<ExamProgress>(key);
  if (!stored || stored.id !== info.id) return null;
  if (stored.phase === "review") return stored;
  const finishedAt = Math.min(now, info.deadline);
  const done: ExamProgress = { ...stored, phase: "review", answers, selected: null, finishedAt, timedOut };
  try {
    runAtomic([...SYNCED_KEYS, RECORDS_KEY, key], () => {
      recordEvent({ type: "mock_exam_complete", ...tallyAnswered(info.questions, answers) });
      recordQuizOutcome({ source: "mock", questions: info.questions, answers, durationMs: finishedAt - info.startedAt });
      localStorage.setItem(key, JSON.stringify(done));
    });
  } catch (error) {
    reloadGamification();
    throw error;
  }
  return done;
}
