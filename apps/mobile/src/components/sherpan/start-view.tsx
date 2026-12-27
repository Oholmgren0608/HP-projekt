import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import type { Suggestion } from "@/lib/larare/suggestion";
import { LARARE_DELPROV, type LarareDelprov, type LarareMode } from "@/lib/larare/types";
import { SUBTEST_BY_ID } from "@/lib/subtests";
import { useTheme } from "~/theme/theme";
import { CalendarDays, Lightbulb, Target } from "../icons";
import { Button, Card, styles, Txt } from "../ui";
import { Composer } from "./composer";

const CHOICES = [
  { mode: "lektion", icon: Lightbulb, title: "Lär mig något", text: "Genomgång ett steg i taget" },
  { mode: "ovning", icon: Target, title: "Öva med hjälp", text: "Uppgifter med ledtrådar" },
  { mode: "planering", icon: CalendarDays, title: "Planera", text: "En studieplan för två veckor" },
] as const satisfies readonly { mode: LarareMode; icon: unknown; title: string; text: string }[];

const PLACEHOLDER: Record<LarareMode, string> = {
  lektion: "Till exempel: räta linjens ekvation",
  ovning: "Till exempel: bara procentuppgifter",
  planering: "Till exempel: tre dagar i veckan",
};

/** Startsidan: ett förslag, tre val och ett fält för den som vet vad hen vill. */
export function StartView({ suggestion, onFollow, mode, onMode, ready, onStart }: {
  suggestion: Suggestion;
  onFollow: (suggestion: Suggestion) => void;
  mode: LarareMode | null;
  onMode: (mode: LarareMode | null) => void;
  ready: boolean;
  onStart: (mode: LarareMode, delprov: LarareDelprov | null, topic: string) => void;
}) {
  const { c } = useTheme();
  const [topic, setTopic] = useState("");
  const start = (delprov: LarareDelprov | null) => onStart(mode ?? "lektion", delprov, topic.trim());
  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16 }}>
        <View style={styles.column}>
          <View style={{ gap: 4 }}>
            <Txt variant="title">Vad gör vi i dag?</Txt>
            <Txt tone="inkSoft">Sherpan är din AI-lärare. Den går ett steg i taget och kan ha fel ibland.</Txt>
          </View>
          <Card style={{ borderColor: c.brand }}>
            <View style={{ gap: 2 }}>
              <Txt variant="smallBold" tone="inkMuted">
                Sherpan föreslår
              </Txt>
              <Txt variant="heading">{suggestion.titel}</Txt>
              <Txt tone="inkSoft">{suggestion.varfor}</Txt>
            </View>
            <Button kind="primary" label={suggestion.typ === "fortsatt" ? "Fortsätt" : "Börja"} disabled={!ready} onPress={() => onFollow(suggestion)} />
          </Card>
          <Txt variant="heading">Eller välj själv</Txt>
          {CHOICES.map(({ mode: id, icon: Icon, title, text }) => (
            <View key={id} style={{ gap: 12 }}>
              <Pressable role="button" aria-expanded={mode === id} aria-label={`${title}. ${text}`} onPress={() => onMode(mode === id ? null : id)}>
                <Card style={{ flexDirection: "row", alignItems: "center", padding: 14, ...(mode === id ? { borderColor: c.brand, backgroundColor: c.accentSoft } : {}) }}>
                  <Icon size={24} color={c.brand} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="bold">{title}</Txt>
                    <Txt variant="small" tone="inkSoft">
                      {text}
                    </Txt>
                  </View>
                </Card>
              </Pressable>
              {mode === id && id !== "planering" ? (
                <View style={{ gap: 8 }}>
                  <Txt variant="smallBold">Vilket delprov?</Txt>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {LARARE_DELPROV.map((d) => (
                      <Button key={d} label={SUBTEST_BY_ID[d].short} disabled={!ready} onPress={() => start(d)} style={{ flexGrow: 1, flexBasis: 72, paddingHorizontal: 8 }} />
                    ))}
                  </View>
                  <Button kind="plain" label="Låt Sherpan välja" disabled={!ready} onPress={() => start(null)} style={{ alignSelf: "flex-start" }} />
                </View>
              ) : null}
              {mode === id && id === "planering" ? (
                <Txt variant="small" tone="inkMuted">
                  Skriv vilka dagar du kan, eller skicka tomt så frågar Sherpan. Du godkänner planen innan den sparas.
                </Txt>
              ) : null}
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 12, paddingBottom: 10 }}>
        <View style={styles.column}>
          <Composer
            value={topic}
            onChange={setTopic}
            onSend={() => start(null)}
            canSend={ready && (topic.trim().length > 0 || mode === "planering")}
            label={mode ? PLACEHOLDER[mode] : "Eller skriv vad du vill ha hjälp med"}
            sendLabel={ready ? "Starta" : "Laddar frågebanken"}
            maxLength={500}
          />
        </View>
      </View>
    </View>
  );
}
