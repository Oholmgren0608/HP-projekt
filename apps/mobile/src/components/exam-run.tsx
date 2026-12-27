import { LayoutGrid, X } from "~/components/icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, View, type ScrollViewInstance } from "react-native";
import { formatCountdown } from "@/lib/countdown";
import { formatNorm } from "@/lib/hp-scores";
import { kindBadge, tally } from "@/lib/practice";
import { BLOCK_LABELS } from "@/lib/practice-modes";
import { formatClock } from "@/lib/practice-timer";
import { estimateNormFromPercent } from "@/lib/progress-history";
import { useHoldReload } from "@/lib/sync/use-hold-reload";
import { useQuiz } from "@/lib/use-quiz";
import { useQuizCountdown } from "@/lib/use-quiz-countdown";
import { finishExam, saveProgress, type ExamProgress, type StoredExam } from "~/lib/exam-store";
import { useScrollToTop } from "~/lib/use-scroll-top";
import { useTheme } from "~/theme/theme";
import { Options, Passage } from "./question";
import { ReviewList } from "./review-list";
import { Button, Card, Notice, Progress, Screen, styles, Txt } from "./ui";

/** Ett provpass från första frågan till genomgången. Går att lämna och fortsätta. */
export function ExamRun({ exam, onLeave, onDone }: { exam: StoredExam; onLeave: () => void; onDone: () => void }) {
  const { info } = exam;
  useHoldReload(true);
  const [progress, setProgress] = useState<ExamProgress>(exam.progress);
  const scroll = useRef<ScrollViewInstance>(null);
  const timedOut = useRef(false);

  const quiz = useQuiz({
    questions: info.questions,
    initial: exam.progress,
    onFinish: (answers) => {
      const done = finishExam(info, answers, timedOut.current, Date.now());
      if (done) setProgress(done);
    },
  });
  const { index, answers, selected } = quiz;
  const running = progress.phase === "quiz";

  useEffect(() => {
    if (running) saveProgress(info.id, { index, answers, selected });
  }, [running, info.id, index, answers, selected]);

  const { remainingSeconds, warning } = useQuizCountdown({
    deadline: info.deadline,
    active: running,
    onExpire: () => {
      timedOut.current = true;
      quiz.finish();
    },
  });
  useScrollToTop(scroll, `${progress.phase}:${index}`);

  if (!running) return <ExamReview exam={{ info, progress }} onDone={onDone} />;
  return (
    <ExamQuestion
      quiz={quiz}
      exam={exam}
      scroll={scroll}
      remaining={remainingSeconds ?? 0}
      warning={warning}
      onLeave={onLeave}
    />
  );
}

function ExamQuestion({
  quiz,
  exam: { info },
  scroll,
  remaining,
  warning,
  onLeave,
}: {
  quiz: ReturnType<typeof useQuiz>;
  exam: StoredExam;
  scroll: React.RefObject<ScrollViewInstance | null>;
  remaining: number;
  warning: "five" | "final" | null;
  onLeave: () => void;
}) {
  const { c } = useTheme();
  const [overview, setOverview] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { questions } = info;
  const current = quiz.current;
  if (!current) return null;

  const isAnswered = (i: number) => quiz.answers[questions[i].id] !== undefined || (i === quiz.index && quiz.selected !== null);
  const answered = questions.filter((_, i) => isAnswered(i)).length;
  const unanswered = questions.length - answered;
  const last = quiz.index >= questions.length - 1;

  function goTo(i: number) {
    setConfirming(false);
    setOverview(false);
    quiz.goTo(i);
  }
  function handIn() {
    if (unanswered > 0 && !confirming) {
      setConfirming(true);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
      return;
    }
    quiz.finish();
  }

  return (
    <Screen
      ref={scroll}
      bottom={
        <View style={styles.row}>
          <Button label="Föregående" disabled={quiz.index === 0} onPress={() => goTo(quiz.index - 1)} />
          <Button
            kind="primary"
            style={{ flex: 1 }}
            label={last ? "Lämna in" : quiz.selected === null ? "Hoppa över" : "Nästa"}
            onPress={() => (last ? handIn() : goTo(quiz.index + 1))}
          />
        </View>
      }
    >
      <View style={styles.between}>
        <Txt variant="smallBold" tone="inkMuted">
          {BLOCK_LABELS[info.block]} · {kindBadge(current.kind)}
        </Txt>
        <Txt
          variant="heading"
          role="timer"
          tone={warning ? "energyInk" : "ink"}
          aria-label={`${Math.ceil(remaining / 60)} minuter kvar`}
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {formatCountdown(remaining)}
        </Txt>
      </View>
      <Progress value={answered} total={questions.length} />
      <View style={styles.between}>
        <Txt variant="small" tone="inkSoft">
          Fråga {quiz.index + 1} av {questions.length}. {answered} besvarade.
        </Txt>
        <View style={{ flexDirection: "row" }}>
          <Button kind="plain" label={overview ? "Dölj" : "Alla frågor"} icon={LayoutGrid} onPress={() => setOverview((v) => !v)} />
          <Button kind="plain" label="Stäng" icon={X} hint="Svaren sparas, men tiden fortsätter att gå" onPress={onLeave} />
        </View>
      </View>
      {overview ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {questions.map((q, i) => {
            const here = i === quiz.index;
            return (
              <Pressable
                key={q.id}
                role="button"
                aria-label={`Fråga ${i + 1}, ${isAnswered(i) ? "besvarad" : "obesvarad"}`}
                aria-selected={here}
                onPress={() => goTo(i)}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  borderWidth: 2,
                  alignItems: "center",
                  justifyContent: "center",
                  borderColor: here ? c.brand : isAnswered(i) ? c.mist : c.lineStrong,
                  backgroundColor: here ? c.accentSoft : isAnswered(i) ? c.mist : c.card,
                }}
              >
                <Txt variant="smallBold" tone={here ? "brand" : "ink"} maxFontSizeMultiplier={1.3}>
                  {i + 1}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {warning ? (
        <Notice>
          <Txt variant="smallBold" tone="energyInk">
            {warning === "final" ? "1 minut kvar. Passet lämnas in automatiskt." : "5 minuter kvar."}
          </Txt>
        </Notice>
      ) : null}
      <Passage passage={current.passage} />
      <Txt variant="question">{current.prompt}</Txt>
      <Options
        options={current.options}
        selected={quiz.selected}
        onSelect={(i) => {
          setConfirming(false);
          quiz.setSelected(i);
        }}
      />
      {confirming ? (
        <Notice>
          <Txt variant="bold">
            {unanswered === 1 ? "1 fråga är obesvarad." : `${unanswered} frågor är obesvarade.`} De räknas som fel.
          </Txt>
          <Button label="Lämna in ändå" onPress={handIn} />
          <Button label="Gå till första obesvarade" onPress={() => goTo(questions.findIndex((_, i) => !isAnswered(i)))} />
        </Notice>
      ) : !last ? (
        <Button kind="plain" label="Lämna in passet" onPress={handIn} />
      ) : null}
    </Screen>
  );
}

function ExamReview({ exam: { info, progress }, onDone }: { exam: StoredExam; onDone: () => void }) {
  const score = useMemo(() => tally(info.questions, progress.answers), [info, progress]);
  const seconds = progress.finishedAt === null ? null : Math.round((progress.finishedAt - info.startedAt) / 1000);
  const norm = estimateNormFromPercent((score.correct / Math.max(1, score.total)) * 100);
  return (
    <Screen bottom={<Button kind="primary" label="Klar" onPress={onDone} />}>
      <Txt variant="title">Resultat</Txt>
      <Card>
        <Txt variant="title">
          {score.correct} av {score.total} rätt
        </Txt>
        <Txt tone="inkSoft">
          Ungefär {formatNorm(norm)} normerat. En uppskattning, inte UHR:s normering.
        </Txt>
        {seconds !== null ? <Txt tone="inkSoft">Tid: {formatClock(seconds)}</Txt> : null}
        {progress.timedOut ? <Txt tone="inkSoft">Tiden tog slut och passet lämnades in. Obesvarade frågor räknades som fel.</Txt> : null}
      </Card>
      <ReviewList questions={info.questions} answers={progress.answers} />
    </Screen>
  );
}
