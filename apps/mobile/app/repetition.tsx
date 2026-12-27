import { router } from "expo-router";
import { X } from "~/components/icons";
import { useMemo, useRef, useState } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { useQuestions } from "@/lib/content/use-questions";
import { dueCards, reviewSrsCard } from "@/lib/error-srs";
import { recordEvent } from "@/lib/gamification/engine";
import { kindBadge, type ChoiceQuestion } from "@/lib/practice";
import { useHoldReload } from "@/lib/sync/use-hold-reload";
import { Feedback } from "~/components/feedback";
import { Options, Passage } from "~/components/question";
import { Button, Loading, Screen, styles, Txt } from "~/components/ui";
import { useReveal, useScrollToTop } from "~/lib/use-scroll-top";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

/** Dagens repetition: frågor som blivit fel tidigare. */
export default function Repetition() {
  const { ready } = useQuestions();
  return ready ? <Cards /> : <Loading label="Laddar frågor…" />;
}

function Cards() {
  useHoldReload(true);
  const [cards, setCards] = useState(dueCards);
  const [done, setDone] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const card = cards[0];
  const question = useMemo((): ChoiceQuestion | null => {
    if (!card) return null;
    const { id, front, passage, options = [], back, explain } = card;
    return { id, kind: card.kind as ChoiceQuestion["kind"], prompt: front, passage, options, correctIndex: options.indexOf(back), explain };
  }, [card]);
  const revealFeedback = useReveal(scroll);
  useScrollToTop(scroll, `${card?.id ?? ""}:${done}`);

  if (!card || !question) {
    return (
      <Screen bottom={<Button kind="primary" label="Klar" onPress={leave} />}>
        <Txt variant="title">Dagens repetition</Txt>
        <Txt tone="inkSoft">
          {done > 0 ? `Klart! Du repeterade ${done} kort.` : "Inga felkort i dag. Frågor du svarar fel på kommer tillbaka här."}
        </Txt>
      </Screen>
    );
  }

  function grade(remembered: boolean) {
    recordEvent({ type: "srs_review", count: 1 });
    reviewSrsCard(card.id, remembered);
    setDone((n) => n + 1);
    setRevealed(false);
    setSelected(null);
    setCards(dueCards());
  }
  function reveal(index: number | null) {
    setSelected(index);
    setRevealed(true);
  }

  return (
    <Screen
      ref={scroll}
      bottom={
        revealed ? (
          <View style={styles.row}>
            <Button label="Glömt" hint="Kortet kommer tillbaka i morgon" onPress={() => grade(false)} style={{ flex: 1 }} />
            <Button kind="primary" label="Kommer ihåg" onPress={() => grade(true)} style={{ flex: 1 }} />
          </View>
        ) : (
          <Button kind="primary" label="Visa svar" onPress={() => reveal(null)} />
        )
      }
    >
      <View style={styles.between}>
        <Txt variant="smallBold" tone="inkMuted">
          {kindBadge(question.kind)} · {cards.length} kvar
        </Txt>
        <Button kind="plain" label="Avsluta" icon={X} onPress={leave} />
      </View>
      <Passage passage={card.passage} />
      <Txt variant="question">{card.front}</Txt>
      <Options
        options={question.options}
        selected={selected}
        onSelect={reveal}
        correctIndex={revealed ? question.correctIndex : undefined}
      />
      {revealed ? <Feedback key={card.id} question={question} chosen={selected} revealOnly={selected === null} onShown={revealFeedback} /> : null}
    </Screen>
  );
}
