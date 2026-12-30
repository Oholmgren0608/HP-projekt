import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useQuestions } from "@/lib/content/use-questions";
import {
  loadPracticeModeSettings,
  savePracticeModeSettings,
  type PracticeModeSettings,
  type RevealMode,
} from "@/lib/practice-modes";
import { chosenCount, PRACTICE_OPTIONS, questionCounts } from "@/lib/practice-options";
import { PracticeSession } from "~/components/practice-session";
import { Button, Card, Chip, Chips, Loading, Screen, Txt } from "~/components/ui";

const TIMER: { value: boolean; label: string }[] = [
  { value: false, label: "Av" },
  { value: true, label: "På" },
];
const REVEAL: { value: RevealMode; label: string }[] = [
  { value: "immediate", label: "Efter varje fråga" },
  { value: "after", label: "När jag är klar" },
];

const goBack = () => (router.canGoBack() ? router.back() : router.replace("/ova"));

export default function PracticeSetup() {
  const { delprov } = useLocalSearchParams<{ delprov: string }>();
  const option = PRACTICE_OPTIONS.find((o) => o.id === delprov);
  const { ready, questions } = useQuestions();
  const [settings, setSettings] = useState<PracticeModeSettings>(loadPracticeModeSettings);
  const [count, setCount] = useState(10);
  const [running, setRunning] = useState(false);

  if (!option) {
    return (
      <Screen>
        <Txt>Delprovet hittades inte.</Txt>
        <Button label="Tillbaka" onPress={goBack} />
      </Screen>
    );
  }

  const available = questions.filter((q) => q.kind === option.id).length;
  const counts = questionCounts(option.isReading, available);
  const chosen = chosenCount(counts, count);

  if (running) {
    return (
      <PracticeSession
        subtest={option.id}
        count={chosen}
        timed={settings.timed}
        reveal={settings.reveal}
        onClose={() => setRunning(false)}
      />
    );
  }

  function update(next: PracticeModeSettings) {
    setSettings(next);
    savePracticeModeSettings(next);
  }

  return (
    <Screen
      bottom={
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Button label="Tillbaka" onPress={goBack} />
          <Button kind="primary" label="Starta" style={{ flex: 1 }} disabled={!ready || chosen === 0} onPress={() => setRunning(true)} />
        </View>
      }
    >
      <View style={{ gap: 6 }}>
        <Txt variant="title">{option.title}</Txt>
        <Txt tone="inkSoft">{option.description}</Txt>
      </View>
      {!ready ? (
        <Loading label="Laddar frågor…" />
      ) : (
        <Card style={{ gap: 20 }}>
          <View style={{ gap: 8 }}>
            <Txt variant="bold">Antal frågor</Txt>
            <Chips label="Antal frågor">
              {counts.map((n) => (
                <Chip key={n} label={String(n)} accessibilityLabel={`${n} frågor`} selected={chosen === n} onPress={() => setCount(n)} />
              ))}
            </Chips>
          </View>
          <View style={{ gap: 8 }}>
            <Txt variant="bold">Timer</Txt>
            <Chips label="Timer">
              {TIMER.map((t) => (
                <Chip key={t.label} label={t.label} selected={settings.timed === t.value} onPress={() => update({ ...settings, timed: t.value })} />
              ))}
            </Chips>
            <Txt variant="small" tone="inkMuted">
              {settings.timed ? "Räknar uppåt medan du svarar. Efteråt ser du snittet per fråga." : "Ingen klocka visas."}
            </Txt>
          </View>
          <View style={{ gap: 8 }}>
            <Txt variant="bold">Visa rätt svar</Txt>
            <Chips label="Visa rätt svar">
              {REVEAL.map((r) => (
                <Chip key={r.value} label={r.label} selected={settings.reveal === r.value} onPress={() => update({ ...settings, reveal: r.value })} />
              ))}
            </Chips>
          </View>
        </Card>
      )}
    </Screen>
  );
}
