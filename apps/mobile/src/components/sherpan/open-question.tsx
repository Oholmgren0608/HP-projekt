import { useEffect, useRef, useState, type ReactNode } from "react";
import { View } from "react-native";
import { CONFIDENCE } from "@/lib/larare/confidence";
import type { ToolCall } from "@/lib/larare/conversation";
import { MAX_THOUGHT_CHARS, type CardAnswer } from "@/lib/larare/lessons";
import type { StallFragaInput } from "@/lib/larare/types";
import { findQuestionById } from "@/lib/practice";
import { plainOptions } from "@/lib/question-layout";
import { Markdown } from "../markdown";
import { Options, QuestionBody } from "../question";
import { TextField } from "../text-field";
import { Button, Card, Notice, Txt } from "../ui";

export const SYFTE: Record<StallFragaInput["syfte"], string> = { gissa: "Gissa först", kontroll: "Kontrollfråga", kartlaggning: "Var står du?" };

type Answering = {
  /** Eleven har redan fått en ledtråd. */
  helped: boolean;
  onAnswer: (answer: CardAnswer) => void;
  onHelp: () => void;
  /** Säkerheten visas under alternativen och ska synas. */
  onChosen: () => void;
};

/** Frågan på skärmen, hel i ett kort: underlag, alternativ och hur säker eleven är. */
export function OpenQuestion({ call, pickedId, left, bankReady, ...answering }: Answering & {
  call: Extract<ToolCall, { name: "stall_fraga" | "ovningsfraga" }>;
  pickedId: string | undefined;
  /** Antal obesvarade frågor, den här inräknad. */
  left: number;
  bankReady: boolean;
}) {
  const more = left > 1 ? ` · ${left - 1} till efter den här` : "";
  if (call.name === "stall_fraga") {
    const { syfte, fraga, typ, alternativ } = call.input;
    return (
      <QuestionCard label={SYFTE[syfte] + more}>
        <Markdown text={fraga} bold />
        {/* När Sherpan tar reda på nivån är "vet inte" ett svar i sig. */}
        <Answers options={typ === "flerval" ? alternativ : null} canHelp={syfte === "kontroll"} {...answering} />
      </QuestionCard>
    );
  }
  const question = findQuestionById(pickedId ?? "");
  if (!question) {
    return (
      <Notice tone="plain">
        <Txt>{bankReady ? "Frågan finns inte längre i frågebanken." : "Laddar frågan …"}</Txt>
        {bankReady ? <Button label="Fortsätt utan den" onPress={() => answering.onAnswer({ index: null, text: "", sakerhet: null })} /> : null}
      </Notice>
    );
  }
  return (
    <QuestionCard label={`Övningsfråga · ${question.kind === "las" ? "LÄS" : question.kind.toUpperCase()}${more}`} note={call.input.anledning}>
      <QuestionBody question={question} />
      <Answers options={question.options} plain={plainOptions(question.kind, question.options)} canHelp {...answering} />
    </QuestionCard>
  );
}

function QuestionCard({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <Card>
      <View>
        <Txt variant="smallBold" tone="inkMuted">
          {label}
        </Txt>
        {note ? (
          <Txt variant="small" tone="inkMuted">
            {note}
          </Txt>
        ) : null}
      </View>
      {children}
    </Card>
  );
}

/** Först svaret, sedan hur säker man är. Det andra valet skickar svaret. */
function Answers({ options, plain, canHelp, helped, onAnswer, onHelp, onChosen }: Answering & {
  /** null = fritextfråga. */
  options: string[] | null;
  plain?: string[] | null;
  canHelp: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState(false);
  const written = text.trim();
  const ready = options ? selected !== null : written.length > 0;

  const chosen = useRef(onChosen);
  useEffect(() => {
    chosen.current = onChosen;
  }, [onChosen]);
  useEffect(() => {
    if (selected === null) return;
    const frame = requestAnimationFrame(() => chosen.current());
    return () => cancelAnimationFrame(frame);
  }, [selected]);

  function submit(sakerhet: number) {
    onAnswer({
      index: options ? selected : null,
      text: options ? (selected !== null ? options[selected] : "") : written,
      sakerhet,
      ...(options && written ? { tanke: written } : {}),
    });
  }

  return (
    <View style={{ gap: 14 }}>
      {options ? <Options options={options} plain={plain} selected={selected} onSelect={setSelected} /> : null}
      {!options || (thinking && ready) ? (
        <TextField label={options ? "Så tänkte jag" : "Ditt svar"} value={text} onChangeText={setText} multiline maxLength={MAX_THOUGHT_CHARS} autoFocus={thinking} />
      ) : null}
      {ready ? (
        <View style={{ gap: 8 }}>
          <Txt variant="bold">Hur säker är du?</Txt>
          <View role="group" aria-label="Hur säker är du?" style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {CONFIDENCE.map((n) => (
              <Button key={n.label} label={n.label} onPress={() => submit(n.value)} style={{ flexGrow: 1, flexBasis: 88, paddingHorizontal: 8 }} />
            ))}
          </View>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12 }}>
        {canHelp && !helped ? (
          <Button kind="plain" label="Vet inte, hjälp mig" onPress={onHelp} />
        ) : (
          <Button kind="plain" label={helped ? "Visa svaret" : "Vet inte"} onPress={() => onAnswer({ index: null, text: "", sakerhet: null })} />
        )}
        {options && ready && !thinking ? <Button kind="plain" label="Skriv hur du tänkte" onPress={() => setThinking(true)} /> : null}
      </View>
    </View>
  );
}
