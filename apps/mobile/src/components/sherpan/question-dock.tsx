import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { MAX_THOUGHT_CHARS, type CardAnswer } from "@/lib/larare/lessons";
import { useTheme } from "~/theme/theme";
import { ChevronDown, ChevronUp } from "../icons";
import { Options } from "../question";
import { TextField } from "../text-field";
import { Button, Chip, Chips, Txt } from "../ui";

const SURE = [0, 25, 50, 75, 100];

/** Rutan i chattfältets plats: går att fälla ihop så att samtalet syns. Den krymper så att knappen syns ovanför tangentbordet. */
export function Dock({ label, startOpen = true, children, footer }: { label: string; startOpen?: boolean; children: ReactNode; footer: ReactNode }) {
  const { c } = useTheme();
  const { height } = useWindowDimensions();
  const [open, setOpen] = useState(startOpen);
  const Chevron = open ? ChevronDown : ChevronUp;
  return (
    <View role="region" aria-label={label} style={{ flexShrink: 1, borderWidth: 2, borderColor: c.lineStrong, borderRadius: 22, backgroundColor: c.card, overflow: "hidden" }}>
      <Pressable
        role="button"
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 16 }}
      >
        <Txt variant="smallBold" tone="inkMuted" style={{ flexShrink: 1 }}>
          {label}
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Txt variant="smallBold" tone="brand">
            {open ? "Fäll ihop" : "Visa frågan"}
          </Txt>
          <Chevron size={16} color={c.brand} />
        </View>
      </Pressable>
      <View style={{ flexShrink: 1, display: open ? "flex" : "none" }}>
        <ScrollView style={{ flexGrow: 0, flexShrink: 1, maxHeight: height * 0.42 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 12 }}>
          {children}
        </ScrollView>
        <View style={{ borderTopWidth: 2, borderColor: c.line, padding: 12 }}>{footer}</View>
      </View>
    </View>
  );
}

/** Frågan som väntar på svar: alternativ, säkerhet och elevens egna tankar. */
export function QuestionDock({
  label,
  children,
  options,
  readFirst = false,
  onAnswer,
}: {
  label: string;
  children: ReactNode;
  /** null = fritextfråga. */
  options: string[] | null;
  /** Uppgiften har en lång text: rutan börjar ihopfälld så att texten syns. */
  readFirst?: boolean;
  onAnswer: (answer: CardAnswer) => void;
}) {
  const [selected, setSelected] = useState<number | "vet-inte" | null>(null);
  const [text, setText] = useState("");
  const [sure, setSure] = useState(50);
  const dontKnow = selected === "vet-inte";
  const written = text.trim();
  const ready = options ? selected !== null : dontKnow || written.length > 0;

  function submit() {
    if (!ready) return;
    const index = typeof selected === "number" ? selected : null;
    onAnswer({
      index,
      text: options ? (index !== null ? options[index] : "") : dontKnow ? "" : written,
      sakerhet: dontKnow ? null : sure,
      // På en fritextfråga är texten svaret, utom när eleven valt "vet inte".
      ...(written && (options || dontKnow) ? { tanke: written } : {}),
    });
  }

  return (
    <Dock label={label} startOpen={!readFirst} footer={<Button kind="primary" label="Svara" disabled={!ready} onPress={submit} />}>
      {children}
      {options ? <Options options={options} selected={typeof selected === "number" ? selected : null} onSelect={setSelected} /> : null}
      <Chips label="Kan du svara?">
        <Chip label="Vet inte" selected={dontKnow} onPress={() => setSelected(dontKnow ? null : "vet-inte")} />
      </Chips>
      {dontKnow ? null : (
        <View style={{ gap: 6 }}>
          <Txt variant="smallBold">Hur säker är du?</Txt>
          <Chips label="Hur säker är du?">
            {SURE.map((n) => (
              <Chip key={n} label={`${n} %`} selected={sure === n} onPress={() => setSure(n)} />
            ))}
          </Chips>
        </View>
      )}
      <TextField
        label={options || dontKnow ? "Så tänkte jag (valfritt)" : "Ditt svar"}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={MAX_THOUGHT_CHARS}
        placeholder={options || dontKnow ? "Varför det svaret?" : "Skriv ditt svar och hur du tänkte"}
      />
    </Dock>
  );
}
