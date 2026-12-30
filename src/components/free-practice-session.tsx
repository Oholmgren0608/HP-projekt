"use client";

import { useMemo, useRef, useState } from "react";
import { recordEvent } from "@/lib/gamification/engine";
import type { ChoiceQuestion, PracticeKind } from "@/lib/practice";
import { buildMixedQuiz, tally, kindBadge } from "@/lib/practice";
import type { RevealMode } from "@/lib/practice-modes";
import { useQuestions } from "@/lib/content/use-questions";
import { PaceNotice } from "@/components/pace-notice";
import { QuestionReviewList } from "@/components/question-review";
import { formatClock } from "@/lib/practice-timer";
import { paceVerdict } from "@/lib/practice-pace";
import { useAnswerTimer } from "@/lib/use-answer-timer";
import { recordQuizOutcome } from "@/lib/quiz-outcome";
import { useQuiz } from "@/lib/use-quiz";
import { primaryLabel } from "@/lib/practice-flow";
import { useHoldReload } from "@/lib/sync/use-hold-reload";
import { QuizOptions } from "@/components/quiz/quiz-options";
import { QuizProgress } from "@/components/quiz/quiz-progress";
import { ResultScene } from "@/components/fjall/result-scene";
import { QuestionView } from "@/components/question-view";
import { AnswerFeedback } from "@/components/answer-feedback";

type Props = {
  subtest: PracticeKind;
  questionCount: number;
  /** Mät tiden med en timer som räknar uppåt. Övningen har aldrig någon tidsgräns. */
  timed?: boolean;
  /** "immediate" visar rätt/fel direkt efter varje besvarad fråga. */
  reveal?: RevealMode;
  onClose: () => void;
};

export function FreePracticeSession({
  subtest,
  questionCount,
  timed = false,
  reveal = "after",
  onClose,
}: Props) {
  useHoldReload(true);
  const [sessionStartTime] = useState(() => Date.now());
  const [durationMs, setDurationMs] = useState<number | null>(null);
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
    const duration = timed ? timer.readMs() : null;
    setDurationMs(duration);
    recordQuizOutcome({
      source: "free",
      questions,
      answers: locked,
      kinds: [subtest],
      durationMs: duration ?? undefined,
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

  /** Registrerat svar på aktuell fråga (visas bara när rättningen sker direkt). */
  const committed = reveal === "immediate" && current ? answers[current.id] : undefined;
  // Timern står still medan rättningen läses, så att snittet visar hur snabbt eleven svarar.
  const timer = useAnswerTimer(timed && phase === "quiz" && current !== undefined && committed === undefined);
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
            {timed ? (
              <span className="rounded bg-[var(--mist)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--ink-soft)]">
                Tid: {formatClock(timer.seconds)}
              </span>
            ) : null}
          </div>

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
            {kindBadge(subtest)}
            {durationMs !== null ? ` · Tid: ${formatClock(Math.floor(durationMs / 1000))}` : null}
          </ResultScene>
          <PaceNotice
            verdict={durationMs !== null ? paceVerdict(durationMs, score.total, [subtest]) : null}
            kinds={[subtest]}
          />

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
