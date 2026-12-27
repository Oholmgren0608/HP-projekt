import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Platform, View } from "react-native";
import { useQuestions } from "@/lib/content/use-questions";
import { kindBadge, type PracticeKind } from "@/lib/practice";
import {
  BLOCK_LABELS,
  buildProvpass,
  EXTENDED_PASS_SECONDS,
  loadProvpassSettings,
  PASS_DISTRIBUTION,
  PASS_QUESTIONS,
  PASS_SECONDS,
  provpassQuestionCount,
  saveProvpassSettings,
  type ProvpassSettings,
} from "@/lib/practice-modes";
import { Button, Card, Chip, Chips, Loading, Screen, Txt } from "~/components/ui";
import { loadExam, startExam } from "~/lib/exam-store";
import { useRevision } from "~/lib/use-revision";

export default function Exams() {
  const { ready, questions } = useQuestions();
  const [settings, setSettings] = useState<ProvpassSettings>(loadProvpassSettings);
  const [failed, setFailed] = useState(false);
  const revision = useRevision();
  const saved = useMemo(() => {
    void revision;
    return loadExam();
  }, [revision]);
  const ongoing = saved?.progress.phase === "quiz";

  const available = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of questions) counts[q.kind] = (counts[q.kind] ?? 0) + 1;
    return counts;
  }, [questions]);
  const count = provpassQuestionCount(settings.block, available);
  const seconds = settings.extendedTime ? EXTENDED_PASS_SECONDS : PASS_SECONDS;

  function update(next: ProvpassSettings) {
    setSettings(next);
    saveProvpassSettings(next);
  }

  function start() {
    const now = Date.now();
    try {
      startExam({ block: settings.block, questions: buildProvpass(settings.block, `provpass:${now}`, available), seconds, now });
    } catch {
      setFailed(true);
      return;
    }
    setFailed(false);
    router.push("/provpass");
  }

  function startNew() {
    if (!ongoing) return start();
    const question = "Det pågående passet tas bort utan att räknas.";
    if (Platform.OS === "web") {
      if (window.confirm(question)) start();
      return;
    }
    Alert.alert("Starta ett nytt pass?", question, [
      { text: "Avbryt", style: "cancel" },
      { text: "Starta nytt", style: "destructive", onPress: start },
    ]);
  }

  return (
    <Screen>
      <View style={{ gap: 6 }}>
        <Txt variant="title">Helt provpass</Txt>
        <Txt tone="inkSoft">Som på provdagen. Du får hoppa över frågor och gå tillbaka, och ser rätt och fel först när du har lämnat in.</Txt>
      </View>
      {saved ? (
        <Card>
          <Txt variant="heading">{ongoing ? "Du har ett pågående pass" : "Senaste passet"}</Txt>
          <Txt tone="inkSoft">
            {BLOCK_LABELS[saved.info.block]}, {saved.info.questions.length} frågor.
            {ongoing ? " Svaren är sparade, men tiden fortsätter att gå." : ""}
          </Txt>
          <Button kind={ongoing ? "primary" : "secondary"} label={ongoing ? "Fortsätt passet" : "Visa genomgången"} onPress={() => router.push("/provpass")} />
        </Card>
      ) : null}
      {!ready ? (
        <Loading label="Laddar frågor…" />
      ) : (
        <Card style={{ gap: 18 }}>
          <View style={{ gap: 8 }}>
            <Txt variant="bold">Del</Txt>
            <Chips label="Del">
              {(["verbal", "kvant"] as const).map((block) => (
                <Chip key={block} label={BLOCK_LABELS[block]} selected={settings.block === block} onPress={() => update({ ...settings, block })} />
              ))}
            </Chips>
            <Txt variant="small" tone="inkMuted">
              {Object.entries(PASS_DISTRIBUTION[settings.block])
                .map(([kind, n]) => `${kindBadge(kind as PracticeKind)} ${n}`)
                .join(", ")}
            </Txt>
          </View>
          <View style={{ gap: 8 }}>
            <Txt variant="bold">Tid</Txt>
            <Chips label="Tid">
              <Chip label="55 minuter" selected={!settings.extendedTime} onPress={() => update({ ...settings, extendedTime: false })} />
              <Chip label="80 minuter" accessibilityLabel="80 minuter, förlängd provtid" selected={settings.extendedTime} onPress={() => update({ ...settings, extendedTime: true })} />
            </Chips>
          </View>
          {count < PASS_QUESTIONS ? (
            <Txt variant="small" tone="inkMuted">
              Frågebanken räcker till {count} av {PASS_QUESTIONS} frågor. Passet får ändå full tid.
            </Txt>
          ) : null}
          {failed ? (
            <Txt tone="coralInk" role="alert">
              Passet gick inte att spara. Kontrollera att telefonen har ledigt utrymme.
            </Txt>
          ) : null}
          <Button kind={ongoing ? "secondary" : "primary"} label={ongoing ? "Starta ett nytt pass" : `Starta: ${count} frågor`} disabled={count === 0} onPress={startNew} />
        </Card>
      )}
    </Screen>
  );
}
