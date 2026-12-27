import { useRef, useState } from "react";
import { Modal, Pressable, View, type ScrollViewInstance } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { kindBadge, type ChoiceQuestion } from "@/lib/practice";
import { answerStatus, excerpt, reviewItems, startFilter, type ReviewFilter } from "~/lib/review";
import { useScrollToTop } from "~/lib/use-scroll-top";
import { useTheme } from "~/theme/theme";
import { Feedback } from "./feedback";
import { Check, ChevronRight, Minus, X } from "./icons";
import { Options, Passage } from "./question";
import { Button, Chip, Chips, Screen, styles, Txt } from "./ui";

const FILTERS: { id: ReviewFilter; label: string; next: string }[] = [
  { id: "wrong", label: "Fel", next: "Nästa fel" },
  { id: "unanswered", label: "Obesvarade", next: "Nästa obesvarade" },
  { id: "all", label: "Alla", next: "Nästa fråga" },
];
const STATUS = {
  right: { label: "Rätt", tone: "successInk", Icon: Check },
  wrong: { label: "Fel", tone: "coralInk", Icon: X },
  unanswered: { label: "Obesvarad", tone: "inkMuted", Icon: Minus },
} as const;

type Props = { questions: ChoiceQuestion[]; answers: Record<string, number> };

/** Passets frågor, en rad var. En rad öppnar frågan med rättningen. */
export function ReviewList({ questions, answers }: Props) {
  const { c } = useTheme();
  const [filter, setFilter] = useState<ReviewFilter>(() => startFilter(questions, answers));
  const [open, setOpen] = useState<number | null>(null);
  const items = reviewItems(questions, answers, filter);
  const position = open === null ? -1 : items.indexOf(open);
  const following = items[position + 1];

  return (
    <View style={{ gap: 12 }}>
      <Chips label="Visa frågor">
        {FILTERS.map((f) => {
          const count = reviewItems(questions, answers, f.id).length;
          return count > 0 || f.id === filter ? (
            <Chip key={f.id} label={`${f.label} (${count})`} selected={filter === f.id} onPress={() => setFilter(f.id)} />
          ) : null;
        })}
      </Chips>
      {items.map((i) => {
        const q = questions[i];
        const { label, tone, Icon } = STATUS[answerStatus(q, answers)];
        const text = excerpt(q);
        return (
          <Pressable
            key={q.id}
            role="button"
            aria-label={`Fråga ${i + 1}, ${kindBadge(q.kind)}, ${label}. ${text}`}
            onPress={() => setOpen(i)}
            style={({ pressed }) => [
              styles.row,
              { padding: 14, borderWidth: 2, borderRadius: 18, borderColor: c.line, backgroundColor: pressed ? c.mist : c.card },
            ]}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.between}>
                <Txt variant="smallBold" tone="inkMuted">
                  {i + 1}. {kindBadge(q.kind)}
                </Txt>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Icon size={16} strokeWidth={3} color={c[tone]} />
                  <Txt variant="smallBold" tone={tone}>
                    {label}
                  </Txt>
                </View>
              </View>
              <Txt numberOfLines={2}>{text}</Txt>
            </View>
            <ChevronRight size={20} color={c.inkMuted} />
          </Pressable>
        );
      })}
      <Modal visible={open !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(null)}>
        <SafeAreaProvider>
          {open === null ? null : (
            <ReviewQuestion
              question={questions[open]}
              number={open + 1}
              total={questions.length}
              chosen={answers[questions[open].id]}
              next={following === undefined ? null : { label: FILTERS.find((f) => f.id === filter)!.next, go: () => setOpen(following) }}
              onClose={() => setOpen(null)}
            />
          )}
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}

function ReviewQuestion({
  question,
  number,
  total,
  chosen,
  next,
  onClose,
}: {
  question: ChoiceQuestion;
  number: number;
  total: number;
  chosen: number | undefined;
  next: { label: string; go: () => void } | null;
  onClose: () => void;
}) {
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll, question.id);
  return (
    <Screen
      ref={scroll}
      bottom={
        <View style={styles.row}>
          <Button label="Till listan" onPress={onClose} style={next ? undefined : { flex: 1 }} />
          {next ? <Button kind="primary" label={next.label} onPress={next.go} style={{ flex: 1 }} /> : null}
        </View>
      }
    >
      <Txt variant="smallBold" tone="inkMuted">
        {kindBadge(question.kind)} · Fråga {number} av {total}
      </Txt>
      <Passage passage={question.passage} />
      <Txt variant="question">{question.prompt}</Txt>
      <Options options={question.options} selected={chosen} correctIndex={question.correctIndex} />
      <Feedback key={question.id} question={question} chosen={chosen} />
    </Screen>
  );
}
