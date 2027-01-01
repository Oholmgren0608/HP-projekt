import { X } from "~/components/icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { formatCountdown } from "@/lib/countdown";
import { recordEvent } from "@/lib/gamification/engine";
import { buildMixedQuiz, kindBadge, tally, type PracticeKind } from "@/lib/practice";
import { answersOnLeave } from "@/lib/practice-flow";
import { recordInterruptedQuiz, recordQuizOutcome } from "@/lib/quiz-outcome";
import { useHoldReload } from "@/lib/sync/use-hold-reload";
import type { RevealMode } from "@/lib/practice-modes";
import { useQuiz } from "@/lib/use-quiz";
import { useQuizCountdown } from "@/lib/use-quiz-countdown";
import { useReveal, useScrollToTop } from "~/lib/use-scroll-top";
import { Feedback } from "./feedback";
import { Options, Passage } from "./question";
import { ReviewList } from "./review-list";
import { Button, Card, Notice, Progress, Screen, styles, Txt } from "./ui";

/** Ett övningspass i ett delprov. Frågebanken måste vara laddad. */
export function PracticeSession({
  subtest,
  count,
  seconds,
  reveal,
  onClose,
}: {
  subtest: PracticeKind;
  count: number;
  /** Tidsgräns, eller null för egen takt. */
  seconds: number | null;
  reveal: RevealMode;
  onClose: () => void;
}) {
  const saveOnLeave = useRef<() => void>(() => {});
  // Före useHoldReload: cleanup körs i deklarationsordning, och passet ska sparas innan en väntande omladdning släpps.
  useEffect(() => () => saveOnLeave.current(), []);
  useHoldReload(true);
  const [startedAt] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);
  const questions = useMemo(() => buildMixedQuiz([subtest], `free:${subtest}:${startedAt}`, count), [subtest, startedAt, count]);
  const scroll = useRef<ScrollViewInstance>(null);
  const logged = useRef(false);

  const quiz = useQuiz({
    questions,
    keepUnsubmitted: reveal !== "immediate",
    onFinish: (answers) => {
      if (logged.current) return;
      logged.current = true;
      recordQuizOutcome({ source: "free", questions, answers, kinds: [subtest] });
      const { correct, total } = tally(questions, answers);
      recordEvent({ type: "practice_session_complete", correct, total });
    },
  });
  const { index, total, answers, selected, current, phase } = quiz;
  useScrollToTop(scroll, `${phase}:${index}`);

  // "Avsluta" och navigering bort avmonterar passet: spara det som hunnit besvaras.
  useEffect(() => {
    saveOnLeave.current = () => {
      if (logged.current) return;
      const left = current ? answersOnLeave(answers, current.id, selected, reveal !== "immediate") : answers;
      logged.current = recordInterruptedQuiz({ source: "free", questions, answers: left, kinds: [subtest] });
    };
  });

  const { remainingSeconds, warning } = useQuizCountdown({
    deadline: seconds ? startedAt + seconds * 1000 : null,
    active: phase === "quiz",
    onExpire: () => {
      setTimedOut(true);
      quiz.finish();
    },
  });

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
  const revealFeedback = useReveal(scroll);

  if (phase === "review") {
    const score = tally(questions, quiz.finalAnswers ?? {});
    return (
      <Screen ref={scroll} bottom={<Button kind="primary" label="Klar" onPress={onClose} />}>
        <Txt variant="title">Resultat</Txt>
        <Card>
          <Txt variant="title">
            {score.correct} av {score.total} rätt
          </Txt>
          <Txt tone="inkSoft">{kindBadge(subtest)}. Resultatet är sparat.</Txt>
          {timedOut ? <Txt tone="inkSoft">Tiden tog slut. Obesvarade frågor räknades som fel.</Txt> : null}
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
          {remainingSeconds !== null ? (
            <Txt variant="smallBold" tone={warning ? "energyInk" : "inkSoft"} style={{ fontVariant: ["tabular-nums"] }}>
              {formatCountdown(remainingSeconds)}
            </Txt>
          ) : null}
          <Button kind="plain" label="Avsluta" icon={X} onPress={onClose} />
        </View>
      </View>
      <Progress value={quiz.answeredCount} total={total} />
      {warning ? (
        <Notice>
          <Txt variant="smallBold" tone="energyInk">
            {warning === "final" ? "1 minut kvar. Övningen avslutas automatiskt." : "5 minuter kvar."}
          </Txt>
        </Notice>
      ) : null}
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
