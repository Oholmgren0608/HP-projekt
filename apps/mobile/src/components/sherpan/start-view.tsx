import { useState } from "react";
import { ScrollView, View } from "react-native";
import { LARARE_DELPROV, type LarareDelprov, type LarareMode } from "@/lib/larare/types";
import { SUBTEST_BY_ID } from "@/lib/subtests";
import { Chip, Chips, styles, Txt } from "../ui";
import { Composer } from "./composer";

const MODES: { id: LarareMode; label: string }[] = [
  { id: "lektion", label: "Lära" },
  { id: "ovning", label: "Öva" },
  { id: "planering", label: "Planera" },
];

const TEXTS: Record<LarareMode, { title: string; example: string }> = {
  lektion: { title: "Vad vill du lära dig?", example: "Till exempel: räta linjens ekvation" },
  ovning: { title: "Vad vill du öva på?", example: "Till exempel: bara procentuppgifter" },
  planering: { title: "Hur vill du plugga?", example: "Till exempel: tre dagar i veckan" },
};

/** Ny lektion: välj Lära, Öva eller Planera, eventuellt delprov, och skriv. */
export function StartView({ mode, onMode, ready, onStart }: {
  mode: LarareMode;
  onMode: (mode: LarareMode) => void;
  ready: boolean;
  onStart: (mode: LarareMode, delprov: LarareDelprov | null, topic: string) => void;
}) {
  const [delprov, setDelprov] = useState<LarareDelprov | null>(null);
  const [topic, setTopic] = useState("");
  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 16 }}>
        <View style={styles.column}>
          <Txt variant="title">{TEXTS[mode].title}</Txt>
          <Txt tone="inkSoft">
            {mode === "planering"
              ? "Sherpan, din AI-lärare, gör en studieplan utifrån dina resultat och den tid du har. Du godkänner planen innan den sparas."
              : "Sherpan är din AI-lärare. Skriv vad du vill, eller skicka tomt så föreslår Sherpan något."}
          </Txt>
          <Chips label="Lära, öva eller planera">
            {MODES.map((m) => (
              <Chip key={m.id} label={m.label} selected={mode === m.id} onPress={() => onMode(m.id)} />
            ))}
          </Chips>
          {mode === "planering" ? null : (
            <View style={{ gap: 8 }}>
              <Txt variant="smallBold">Delprov (valfritt)</Txt>
              <Chips label="Delprov, valfritt">
                {LARARE_DELPROV.map((id) => (
                  <Chip key={id} label={SUBTEST_BY_ID[id].short} selected={delprov === id} onPress={() => setDelprov(delprov === id ? null : id)} />
                ))}
              </Chips>
            </View>
          )}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 12, paddingBottom: 10 }}>
        <View style={styles.column}>
          <Composer
            value={topic}
            onChange={setTopic}
            onSend={() => onStart(mode, mode === "planering" ? null : delprov, topic.trim())}
            canSend={ready}
            label={TEXTS[mode].example}
            sendLabel={ready ? "Starta" : "Laddar frågebanken"}
            maxLength={500}
          />
        </View>
      </View>
    </View>
  );
}
