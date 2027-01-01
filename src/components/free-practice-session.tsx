"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { recordEvent } from "@/lib/gamification/engine";
import type { ChoiceQuestion, PracticeKind } from "@/lib/practice";
import { buildMixedQuiz, tally, kindBadge } from "@/lib/practice";
import type { RevealMode } from "@/lib/practice-modes";
import { useQuestions } from "@/lib/content/use-questions";
import { QuestionReviewList } from "@/components/question-review";
import { formatClock } from "@/lib/practice-timer";
import { formatCountdown } from "@/lib/countdown";
import { useQuizCountdown } from "@/lib/use-quiz-countdown";
import { recordInterruptedQuiz, recordQuizOutcome } from "@/lib/quiz-outcome";
import { useQuiz } from "@/lib/use-quiz";
import { answersOnLeave, primaryLabel, sessionSeconds } from "@/lib/practice-flow";
import { useHoldReload } from "@/lib/sync/use-hold-reload";
import { QuizOptions } from "@/components/quiz/quiz-options";
import { QuizProgress } from "@/components/quiz/quiz-progress";
import { ResultScene } from "@/components/fjall/result-scene";
import { QuestionView } from "@/components/question-view";
import { AnswerFeedback } from "@/components/answer-feedback";

type Props = {
  subtest: PracticeKind;
  questionCount: number;
  /** Tidsgräns i sekunder, eller null för att öva utan klocka. */
  timeLimitSeconds?: number | null;
  /** "immediate" visar rätt/fel direkt efter varje besvarad fråga. */
  reveal?: RevealMode;
  onClose: () => void;
};

export function FreePracticeSession({
  subtest,
  questionCount,
  timeLimitSeconds = null,
  reveal = "after",
  onClose,
}: Props) {
  const saveOnLeaveRef = useRef<() => void>(() => {});
  // Före useHoldReload: cleanup körs i deklarationsordning, och passet ska sparas innan en väntande omladdning släpps.
  useEffect(() => () => saveOnLeaveRef.current(), []);
  useHoldReload(true);
  const [sessionStartTime] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  // Tidsgränsen räknas från det att övningen startar.
  const [deadline] = useState(() =>
    timeLimitSeconds && timeLimitSeconds > 0 ? Date.now() + timeLimitSeconds * 1000 : null,
  );
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const seed = `free:${subtest}:${sessionStartTime}`;
  const { ready: questionsReady } = useQuestions();

  const questions = useMemo(() => {
    if (!questionsReady) return [] as ChoiceQuestion[];
    return buildMixedQuiz([subtest], seed, questionCount);
  }, [subtest, seed, questionCount, questionsReady]);

  const loggedRef = useRef(false);

  function logQuizOnce(locked: Record<string, number>) {
    if (loggedRef.current) return;
    loggedRef.current = true;
    setFinishedAt(Date.now());
    recordQuizOutcome({
      source: "free",
      questions,
      answers: locked,
      kinds: [subtest],
    });
    const result = tally(questions, locked);
    recordEvent({
      type: "practice_session_complete",
      correct: result.correct,
      total: result.total,
    });
  }

  const quiz = useQuiz({
    questions,
    onFinish: logQuizOnce,
    keepUnsubmitted: reveal !== "immediate",
  });

  const {
    index,
    total,
    answers,
    finalAnswers,
    selected,
    setSelected,
    phase,
    current,
    answeredCount,
    submitAnswer,
    commitAnswer,
    goPrevious,
  } = quiz;

  // "Stäng" och navigering bort avmonterar passet: spara det som hunnit besvaras.
  useEffect(() => {
    saveOnLeaveRef.current = () => {
      if (loggedRef.current) return;
      const left = current
        ? answersOnLeave(answers, current.id, selected, reveal !== "immediate")
        : answers;
      loggedRef.current = recordInterruptedQuiz({ source: "free", questions, answers: left, kinds: [subtest] });
    };
  });

  // Nedräkning, varningar och avslut delas med provpasset.
  const { remainingSeconds, warning } = useQuizCountdown({
    deadline,
    active: phase === "quiz",
    onExpire: () => {
      setTimedOut(true);
      quiz.finish();
    },
  });

  /** Registrerat svar på aktuell fråga (visas bara när rättningen sker direkt). */
  const committed = reveal === "immediate" && current ? answers[current.id] : undefined;
  // En fråga rapporteras högst en gång per pass: annars dubbelräknas XP,
  // statistik och dagliga uppdrag när man går tillbaka och skickar samma svar igen.
  const reportedRef = useRef<Set<string>>(new Set());

  function handleSubmit() {
    if (selected !== null && current && !reportedRef.current.has(current.id)) {
      reportedRef.current.add(current.id);
      recordEvent({ type: "question", correct: selected === current.correctIndex });
    }
    // Direkt rättning: registrera svaret och stanna kvar på frågan så att
    // rätt/fel hinner visas innan man går vidare.
    if (reveal === "immediate") commitAnswer();
    else leave(submitAnswer);
  }

  /** Nästa fråga börjar överst, även när rättningen gjorde sidan lång. */
  function leave(move: () => void) {
    move();
    if ((topRef.current?.getBoundingClientRect().top ?? 0) < 0) topRef.current?.scrollIntoView({ block: "start" });
  }

  const score = useMemo(
    () => tally(questions, finalAnswers ?? {}),
    [finalAnswers, questions],
  );

  const elapsedSeconds = sessionSeconds(sessionStartTime, now, finishedAt);

  // Klockan för "Tid:"-märket; när en tidsgräns finns sköter nedräkningen ticken.
  useEffect(() => {
    if (phase !== "quiz" || deadline !== null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [phase, deadline]);

  function handleRestart() {
    onClose();
  }

  return (
    <div ref={topRef} className="kort scroll-mt-20 p-5 sm:p-6 md:scroll-mt-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div>
          <p className="text-xs font-medium text-[var(--brand)]">
            Fri övning · {kindBadge(subtest)}
          </p>
          {/* Sidans h1 göms under passet, så passets namn är h1. */}
          <h1 className="mt-1 font-[family-name:var(--font-display)] font-semibold text-2xl text-[var(--ink)]">
            {kindBadge(subtest)}-övning
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="fjall-btn fjall-btn-sm"
        >
          Stäng
        </button>
      </div>

      {phase === "quiz" && !questionsReady ? (
        <div className="mt-5 flex items-center justify-center gap-2 py-10 text-sm text-[var(--ink-muted)]">
          <span className="size-4 animate-spin rounded-full border-2 border-[var(--line)] border-t-[var(--brand)]" />
          Laddar frågor…
        </div>
      ) : null}

      {phase === "quiz" && current ? (
        <div className="mt-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--ink-muted)]">
            <span>
              Fråga {index + 1} av {total}
            </span>
            {remainingSeconds !== null ? (
              <span
                className={`rounded px-2 py-0.5 text-xs font-medium tabular-nums ${
                  warning
                    ? "bg-[var(--energy-soft)] text-[var(--energy-ink)]"
                    : "bg-[var(--mist)] text-[var(--ink-soft)]"
                }`}
              >
                Tid kvar: {formatCountdown(remainingSeconds)}
              </span>
            ) : (
              <span className="rounded bg-[var(--mist)] px-2 py-0.5 text-xs font-medium text-[var(--ink-soft)]">
                Tid: {formatClock(elapsedSeconds)}
              </span>
            )}
          </div>

          {warning ? (
            <p
              role="status"
              className="text-sm font-medium text-[var(--energy-ink)]"
            >
              {warning === "final"
                ? "1 minut kvar — övningen avslutas automatiskt."
                : "5 minuter kvar."}
            </p>
          ) : null}

          <QuizProgress current={answeredCount} total={total} />

          <QuestionView key={current.id} question={current} position={index + 1}>
            <QuizOptions
              questionId={current.id}
              options={current.options}
              selected={committed ?? selected}
              onSelect={setSelected}
              correctIndex={committed === undefined ? undefined : current.correctIndex}
            />
            {committed !== undefined ? <AnswerFeedback question={current} chosen={committed} scrollIntoView /> : null}
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={committed === undefined && selected === null}
                onClick={committed !== undefined ? () => leave(submitAnswer) : handleSubmit}
                className="fjall-btn fjall-btn-primary"
              >
                {primaryLabel({ isLast: index >= total - 1, immediate: reveal === "immediate", graded: committed !== undefined })}
              </button>
              <button
                type="button"
                onClick={() => leave(goPrevious)}
                disabled={index === 0}
                className="fjall-btn"
              >
                Föregående
              </button>
            </div>
          </QuestionView>
        </div>
      ) : null}

      {phase === "review" ? (
        <div className="mt-5 space-y-5">
          <ResultScene label="Resultat" correct={score.correct} total={score.total}>
            {kindBadge(subtest)} · Tid: {formatClock(elapsedSeconds)}
          </ResultScene>
          {timedOut ? (
            <p className="text-sm text-[var(--ink)]">
              Tiden tog slut — besvarade frågor rättades och obesvarade räknades som fel.
            </p>
          ) : null}

          <QuestionReviewList questions={questions} answers={finalAnswers ?? {}} />

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRestart}
              className="fjall-btn fjall-btn-primary"
            >
              Ny övning
            </button>
            <button
              type="button"
              onClick={onClose}
              className="fjall-btn"
            >
              Till övningsval
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
