import { useState } from "react";
import { ScrollView, View } from "react-native";
import { formatDateLong, todayKey } from "@/lib/exam-date";
import { loadCountedHistory, PROGNOSIS_MIN_KIND_QUESTIONS } from "@/lib/progress-history";
import { canUndo, type RestartScope } from "@/lib/restart";
import { currentBreak, declineRestart, restartResults, undoRestartResults } from "@/lib/restart-results";
import { loadRestart } from "@/lib/restart-store";
import { Repeat } from "./icons";
import { Sheet } from "./sherpan/sheet";
import { Button, Card, Chip, Chips, Notice, styles, Txt } from "./ui";

const SCOPES: { id: RestartScope; label: string }[] = [
  { id: "allt", label: "Allt" },
  { id: "kvant", label: "Bara kvant" },
  { id: "verbal", label: "Bara verbalt" },
];

const day = (iso: string) => formatDateLong(todayKey(new Date(iso)));

function RestartSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [scope, setScope] = useState<RestartScope>("allt");
  const [cards, setCards] = useState(false);
  const [state, setState] = useState<"val" | "arbetar" | "klart">("val");

  function close() {
    onClose();
    setState("val");
    setCards(false);
    setScope("allt");
  }

  return (
    <Sheet open={open} onClose={close} title={state === "klart" ? "Klart, nu börjar du om" : "Börja om mätningen"}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={styles.column}>
          {state === "klart" ? (
            <>
              <Txt role="status">
                Svara på minst {PROGNOSIS_MIN_KIND_QUESTIONS} frågor i ett delprov så får du en ny prognos. Du kan ångra under Profil.
              </Txt>
              <Button kind="primary" label="Klar" onPress={close} />
            </>
          ) : (
            <>
              <Txt tone="inkSoft">Prognosen och Sherpan räknar bara det du gör från och med nu. Inget raderas, så du kan ångra dig.</Txt>
              <View style={{ gap: 8 }}>
                <Txt variant="bold">Gäller</Txt>
                <Chips label="Gäller">
                  {SCOPES.map((s) => (
                    <Chip key={s.id} label={s.label} selected={scope === s.id} onPress={() => setScope(s.id)} />
                  ))}
                </Chips>
              </View>
              <View style={{ gap: 8 }}>
                <Txt variant="bold">Felkorten i Dagens repetition</Txt>
                <Chips label="Felkorten i Dagens repetition">
                  <Chip label="Behåll" selected={!cards} onPress={() => setCards(false)} />
                  <Chip label="Göm" selected={cards} onPress={() => setCards(true)} />
                </Chips>
              </View>
              <Notice tone="plain">
                <Txt variant="small" tone="inkSoft">
                  Det här behåller du: XP, streak, dueller, flashcards, ditt inmatade HP-resultat och vilka frågor du har sett.
                </Txt>
              </Notice>
              <Button
                kind="primary"
                label="Börja om"
                busy={state === "arbetar"}
                onPress={() => {
                  setState("arbetar");
                  void restartResults(scope, cards).then(() => setState("klart"));
                }}
              />
            </>
          )}
        </View>
      </ScrollView>
    </Sheet>
  );
}

/** Under Profil: börja om, eller se från när resultaten räknas och ångra. */
export function RestartCard() {
  const [open, setOpen] = useState(false);
  const [, setChanged] = useState(0);
  const restart = loadRestart();
  const [kvant, verbal] = [restart.kvant.fran, restart.verbal.fran];
  const practised = loadCountedHistory().some((e) => e.type === "quiz");
  if (!practised && !kvant && !verbal && !open) return null;
  return (
    <Card>
      <Txt variant="heading">Har du blivit bättre på annat håll?</Txt>
      <Txt tone="inkSoft">Börja om mätningen, så drar gamla resultat inte ner prognosen eller Sherpans bild av vad du kan.</Txt>
      {kvant ? <Txt variant="small">Kvant räknas från {day(kvant)}.</Txt> : null}
      {verbal ? <Txt variant="small">Verbalt räknas från {day(verbal)}.</Txt> : null}
      {practised ? <Button label="Börja om mätningen" icon={Repeat} onPress={() => setOpen(true)} /> : null}
      {canUndo(restart) ? (
        <Button
          label="Ångra omstarten"
          onPress={() => {
            undoRestartResults();
            setChanged((n) => n + 1);
          }}
        />
      ) : null}
      <RestartSheet open={open} onClose={() => setOpen(false)} />
    </Card>
  );
}

/** På startsidan efter ett långt uppehåll. `onChange` låter sidan läsa om prognosen. */
export function WelcomeBack({ onChange }: { onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [pause, setPause] = useState(currentBreak);
  if (!pause) return null;
  return (
    <Card>
      <Txt variant="heading">Välkommen tillbaka!</Txt>
      <Txt tone="inkSoft">
        Du övade senast för {pause.days} dagar sedan. Har du pluggat på annat håll sedan dess kan du börja om mätningen, så att gamla resultat inte drar ner din prognos.
      </Txt>
      <Button label="Börja om mätningen" onPress={() => setOpen(true)} />
      <Button
        kind="plain"
        label="Nej, fortsätt som förut"
        onPress={() => {
          declineRestart(pause.since);
          setPause(null);
        }}
      />
      <RestartSheet
        open={open}
        onClose={() => {
          setOpen(false);
          setPause(currentBreak());
          onChange();
        }}
      />
    </Card>
  );
}
