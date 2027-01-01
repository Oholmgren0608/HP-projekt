"use client";

import { useEffect, useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import { loadQuestions } from "@/lib/content/questions-provider";
import { recordEvent } from "@/lib/gamification/engine";
import { kindBadge, type PracticeKind } from "@/lib/practice";
import {
  SRS_BATCH_SIZE,
  SRS_EVENT,
  dueCards,
  reviewSrsCard,
  srsBatch,
  type SrsCard,
  type SrsGrade,
} from "@/lib/error-srs";
import { findQuestionById } from "@/lib/practice";
import { AnswerFeedback, Explanation } from "@/components/answer-feedback";
import { QuestionView } from "@/components/question-view";
import { QuizOptions } from "@/components/quiz/quiz-options";
import { Goat } from "@/components/fjall/goat";

export function DailySrsReview() {
  const [cards, setCards] = useState<SrsCard[]>(dueCards);
  // Korten visas först när frågebanken har laddats: innan dess vet vi inte
  // vilka frågor som fortfarande är publicerade.
  const [bankReady, setBankReady] = useState(false);
  const mounted = useHydrated();
  const [revealed, setRevealed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [done, setDone] = useState(0);
  const [limit, setLimit] = useState(SRS_BATCH_SIZE);

  function refresh() {
    setCards(dueCards());
  }

  useEffect(() => {
    let cancelled = false;
    // Läs om korten när frågebanken har laddats: först då vet vi vilka frågor
    // som fortfarande är publicerade (och vilket facit som gäller).
    void loadQuestions().then(() => {
      if (cancelled) return;
      setBankReady(true);
      refresh();
    });
    const onChange = () => refresh();
    window.addEventListener(SRS_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      cancelled = true;
      window.removeEventListener(SRS_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  if (!mounted || !bankReady) return null;

  if (cards.length === 0) {
    return (
      <div className="kort p-5 sm:p-6">
        <p className="text-xs font-medium text-[var(--ink-muted)]">
          Dagens repetition
        </p>
        <p className="mt-3 text-[var(--ink-muted)]">
          Inga felkort i dag. Frågor du svarar fel på kommer tillbaka i morgon.
        </p>
        {done > 0 ? (
          <p className="mt-2 text-sm font-medium text-[var(--ink)]">
            Bra — {done} kort repetade den här sessionen.
          </p>
        ) : null}
      </div>
    );
  }

  const { left, paused } = srsBatch(cards.length, done, limit);

  if (paused) {
    return (
      <div className="kort p-5 sm:p-6">
        <p className="text-xs font-medium text-[var(--ink-muted)]">
          Dagens repetition
        </p>
        <p className="mt-3 text-[var(--ink)]">
          Klart för nu: {done} kort. Du har {cards.length} kort kvar i dag.
        </p>
        <button type="button" onClick={() => setLimit(done + SRS_BATCH_SIZE)} className="fjall-btn mt-4">
          Fortsätt med fler
        </button>
      </div>
    );
  }

  const card = cards[0];
  const options = card.options ?? [];
  const hasOptions = options.length > 0;
  const question = {
    id: card.id,
    kind: card.kind,
    prompt: card.front,
    passage: card.passage,
    options,
    correctIndex: options.indexOf(card.back),
    explain: card.explain,
    // Bilden hämtas ur banken, så att även kort som skapades innan bilden fanns får den.
    figureUrl: findQuestionById(card.id)?.figureUrl,
  };
  const pickedCorrect = selected !== null && selected === question.correctIndex;
  const pickedWrong = selected !== null && !pickedCorrect;

  function grade(result: SrsGrade) {
    recordEvent({ type: "srs_review", count: 1 });
    reviewSrsCard(card.id, result);
    setDone((n) => n + 1);
    setRevealed(false);
    setSelected(null);
    setCards(dueCards());
  }

  function pickOption(index: number) {
    if (revealed) return;
    setSelected(index);
    setRevealed(true);
  }

  // Utan alternativ rättar användaren sig själv, och då väntar geten.
  const pose = !revealed || !hasOptions || selected === null ? "ready" : pickedCorrect ? "cheer" : "reflect";

  return (
    <div className="pt-10">
      <Goat pose={pose} className="pointer-events-none relative z-[1] -mb-1.5 ml-auto mr-5 h-36 w-auto" />
      <div className="kort p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Dagens repetition
            </p>
            <h3 className="mt-1 font-[family-name:var(--font-display)] font-semibold text-2xl text-[var(--ink)]">
              {left} felkort att repetera
            </h3>
          </div>
          <span className="rounded bg-[var(--mist)] px-2 py-0.5 text-xs font-medium text-[var(--ink-soft)]">
            {kindBadge(card.kind as PracticeKind)}
          </span>
        </div>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          {hasOptions
            ? "Välj det alternativ du tror är rätt. Vid rätt svar väljer du om du kunde den eller gissade. Vid fel kommer kortet igen i morgon."
            : "Visa svaret och välj om du kunde den eller vill se kortet igen i morgon."}
        </p>

        <div className="mt-5">
          <QuestionView key={card.id} question={question}>
            {hasOptions ? (
              <QuizOptions
                questionId={card.id}
                options={options}
                selected={selected}
                onSelect={pickOption}
                correctIndex={revealed ? question.correctIndex : undefined}
              />
            ) : null}
            {revealed ? (
              <>
                {hasOptions ? (
                  <AnswerFeedback question={question} chosen={selected} revealOnly scrollIntoView />
                ) : (
                  <>
                    <p className="font-semibold text-[var(--ink)]">Svar: {card.back}</p>
                    <Explanation question={question} chosen={null} />
                  </>
                )}
                <div className="flex flex-wrap gap-3 pt-2">
                  {pickedWrong ? (
                    <button type="button" onClick={() => grade("fel")} className="fjall-btn fjall-btn-primary">
                      Igen i morgon
                    </button>
                  ) : (
                    <>
                      {pickedCorrect ? (
                        <button type="button" onClick={() => grade("gissade")} className="fjall-btn">
                          Gissade
                        </button>
                      ) : (
                        <button type="button" onClick={() => grade("fel")} className="fjall-btn">
                          Igen i morgon
                        </button>
                      )}
                      <button type="button" onClick={() => grade("kunde")} className="fjall-btn fjall-btn-primary">
                        Kunde den
                      </button>
                    </>
                  )}
                </div>
              </>
            ) : (
              <button type="button" onClick={() => setRevealed(true)} className="fjall-btn">
                Visa svar
              </button>
            )}
          </QuestionView>
        </div>
      </div>
    </div>
  );
}
