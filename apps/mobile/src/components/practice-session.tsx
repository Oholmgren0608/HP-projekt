import { X } from "~/components/icons";
import { useMemo, useRef, useState } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { recordEvent } from "@/lib/gamification/engine";
import { buildMixedQuiz, kindBadge, tally, type PracticeKind } from "@/lib/practice";
import { paceText, paceVerdict } from "@/lib/practice-pace";
import { formatClock } from "@/lib/practice-timer";
import { recordQuizOutcome } from "@/lib/quiz-outcome";
import { useHoldReload } from "@/lib/sync/use-hold-reload";
import type { RevealMode } from "@/lib/practice-modes";
import { useAnswerTimer } from "@/lib/use-answer-timer";
import { useQuiz } from "@/lib/use-quiz";
import { useReveal, useScrollToTop } from "~/lib/use-scroll-top";
import { Feedback } from "./feedback";
import { Options, Passage } from "./question";
import { ReviewList } from "./review-list";
import { Button, Card, Progress, Screen, styles, Txt } from "./ui";

/** Ett övningspass i ett delprov. Frågebanken måste vara laddad. */
export function PracticeSession({
  subtest,
  count,
  timed,
  reveal,
  onClose,
}: {
  subtest: PracticeKind;
  count: number;
  /** Mät tiden med en timer som räknar uppåt. Övningen har aldrig någon tidsgräns. */
  timed: boolean;
  reveal: RevealMode;
  onClose: () => void;
}) {
  useHoldReload(true);
  const [startedAt] = useState(() => Date.now());
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const questions = useMemo(() => buildMixedQuiz([subtest], `free:${subtest}:${startedAt}`, count), [subtest, startedAt, count]);
  const scroll = useRef<ScrollViewInstance>(null);
  const logged = useRef(false);

  const quiz = useQuiz({
    questions,
    onFinish: (answers) => {
      if (logged.current) return;
      logged.current = true;
      const duration = timed ? timer.readMs() : null;
      setDurationMs(duration);
      recordQuizOutcome({ source: "free", questions, answers, kinds: [subtest], durationMs: duration ?? undefined });
      const { correct, total } = tally(questions, answers);
      recordEvent({ type: "practice_session_complete", correct, total });
    },
  });
  const { index, total, answers, selected, current, phase } = quiz;
  useScrollToTop(scroll, `${phase}:${index}`);

  // En fråga ger XP högst en gång per pass, även om man går tillbaka och svarar igen.
  const reported = useRef(new Set<string>());
  function answer() {
    if (selected === null || !current) return;
    if (!reported.current.has(current.id)) {
      reported.current.add(current.id);
      recordEvent({ type: "question", correct: selected === current.correctIndex });
    }
    if (reveal === "immediate") quiz.commitAnswer();
    else quiz.submitAnswer();
  }

  const committed = reveal === "immediate" && current ? answers[current.id] : undefined;
  // Timern står still medan rättningen läses, så att snittet visar hur snabbt eleven svarar.
  const timer = useAnswerTimer(timed && phase === "quiz" && current !== undefined && committed === undefined);
  const revealFeedback = useReveal(scroll);

  if (phase === "review") {
    const score = tally(questions, quiz.finalAnswers ?? {});
    const pace = durationMs !== null ? paceVerdict(durationMs, score.total, [subtest]) : null;
    return (
      <Screen ref={scroll} bottom={<Button kind="primary" label="Klar" onPress={onClose} />}>
        <Txt variant="title">Resultat</Txt>
        <Card>
          <Txt variant="title">
            {score.correct} av {score.total} rätt
          </Txt>
          <Txt tone="inkSoft">{kindBadge(subtest)}. Resultatet är sparat.</Txt>
          {durationMs !== null ? <Txt tone="inkSoft">Tid: {formatClock(Math.floor(durationMs / 1000))}</Txt> : null}
          {pace ? <Txt tone="inkSoft">{paceText(pace)}</Txt> : null}
        </Card>
        <ReviewList questions={questions} answers={quiz.finalAnswers ?? {}} />
      </Screen>
    );
  }

  if (!current) {
    return (
      <Screen>
        <Txt>Det finns inga frågor att visa just nu.</Txt>
        <Button label="Tillbaka" onPress={onClose} />
      </Screen>
    );
  }

  const last = index >= total - 1;
  return (
    <Screen
      ref={scroll}
      bottom={
        <View style={styles.row}>
          <Button label="Föregående" disabled={index === 0} onPress={quiz.goPrevious} />
          <Button
            kind="primary"
            style={{ flex: 1 }}
            label={reveal === "immediate" && committed === undefined ? "Svara" : last ? "Visa resultat" : "Nästa fråga"}
            disabled={committed === undefined && selected === null}
            onPress={committed !== undefined ? quiz.submitAnswer : answer}
          />
        </View>
      }
    >
      <View style={styles.between}>
        <Txt variant="smallBold" tone="inkMuted">
          {kindBadge(subtest)} · Fråga {index + 1} av {total}
        </Txt>
        <View style={styles.row}>
          {timed ? (
            <Txt variant="smallBold" tone="inkSoft" style={{ fontVariant: ["tabular-nums"] }}>
              {formatClock(timer.seconds)}
            </Txt>
          ) : null}
          <Button kind="plain" label="Avsluta" icon={X} onPress={onClose} />
        </View>
      </View>
      <Progress value={quiz.answeredCount} total={total} />
      <Passage passage={current.passage} />
      <Txt variant="question">{current.prompt}</Txt>
      {committed === undefined ? (
        <Options options={current.options} selected={selected} onSelect={quiz.setSelected} />
      ) : (
        <>
          <Options options={current.options} selected={committed} correctIndex={current.correctIndex} />
          <Feedback key={current.id} question={current} chosen={committed} onShown={revealFeedback} />
        </>
      )}
    </Screen>
  );
}
