import { MathText } from "@/components/math-text";
import { QuestionFigure } from "@/components/question-figure";
import { QuestionSource } from "@/components/question-source";
import { QuizOptions } from "@/components/quiz/quiz-options";
import type { CardAnswer } from "@/lib/larare/lessons";
import type { ChoiceQuestion } from "@/lib/practice";
import { AnswerNote } from "./answer-note";

/**
 * En övningsfråga ur banken (verktyget ovningsfraga). Texten och figuren står i
 * samtalet; tills frågan är besvarad ligger alternativen i chattrutan.
 */
export function PracticeCard({
  question,
  anledning,
  answer,
}: {
  question: ChoiceQuestion;
  anledning: string;
  answer: CardAnswer | undefined;
}) {
  return (
    <section data-open-question={answer ? undefined : ""} className="kort p-4 sm:p-5">
      <p className="text-[13px] font-medium text-[var(--ink-muted)]">Övningsfråga · {question.kind.toUpperCase()}</p>
      {anledning ? <p className="mt-1 text-sm text-[var(--ink-muted)]">{anledning}</p> : null}
      {question.passage ? (
        <div className="mt-3 whitespace-pre-line text-[var(--ink)]">
          <MathText>{question.passage}</MathText>
        </div>
      ) : null}
      {question.figureUrl ? (
        <div className="mt-3">
          <QuestionFigure question={question} />
        </div>
      ) : null}
      {answer ? <p className="mt-3 whitespace-pre-line font-medium text-[var(--ink)]"><MathText>{question.prompt}</MathText></p> : null}
      <QuestionSource id={question.id} />
      {answer ? (
        <>
          <div className="mt-4">
            <QuizOptions
              questionId={question.id}
              options={question.options}
              selected={answer.index}
              disabled
              correctIndex={question.correctIndex}
            />
          </div>
          <AnswerNote answer={answer} />
        </>
      ) : null}
    </section>
  );
}
