import { router } from "expo-router";
import { X } from "~/components/icons";
import { useRef, useState } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { useQuestions } from "@/lib/content/use-questions";
import { dueCards, reviewSrsCard } from "@/lib/error-srs";
import { recordEvent } from "@/lib/gamification/engine";
import { kindBadge, type PracticeKind } from "@/lib/practice";
import { useHoldReload } from "@/lib/sync/use-hold-reload";
import { Options, Passage } from "~/components/question";
import { Button, Loading, Screen, styles, Txt } from "~/components/ui";
import { useScrollToTop } from "~/lib/use-scroll-top";
import { useTheme } from "~/theme/theme";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

/** Dagens repetition: frågor som blivit fel tidigare. */
export default function Repetition() {
  const { ready } = useQuestions();
  return ready ? <Cards /> : <Loading label="Laddar frågor…" />;
}

function Cards() {
  const { c } = useTheme();
  useHoldReload(true);
  const [cards, setCards] = useState(dueCards);
  const [done, setDone] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const card = cards[0];
  useScrollToTop(scroll, `${card?.id ?? ""}:${done}`);

  if (!card) {
    return (
      <Screen bottom={<Button kind="primary" label="Klar" onPress={leave} />}>
        <Txt variant="title">Dagens repetition</Txt>
        <Txt tone="inkSoft">
          {done > 0 ? `Klart! Du repeterade ${done} kort.` : "Inga felkort i dag. Frågor du svarar fel på kommer tillbaka här."}
        </Txt>
      </Screen>
    );
  }

  const options = card.options ?? [];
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
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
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
          {kindBadge(card.kind as PracticeKind)} · {cards.length} kvar
        </Txt>
        <Button kind="plain" label="Avsluta" icon={X} onPress={leave} />
      </View>
      <Passage passage={card.passage} />
      <Txt variant="question">{card.front}</Txt>
      <Options
        options={options}
        selected={selected}
        onSelect={reveal}
        correctIndex={revealed ? options.indexOf(card.back) : undefined}
      />
      {revealed ? (
        <View role="status" style={{ borderRadius: 16, padding: 16, gap: 6, backgroundColor: c.mist }}>
          <Txt variant="bold">Rätt svar: {card.back}</Txt>
          <Txt>{card.explain}</Txt>
        </View>
      ) : null}
    </Screen>
  );
}
