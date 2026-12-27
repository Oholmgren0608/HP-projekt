import { useState } from "react";
import { Pressable, View } from "react-native";
import { confidenceLabel } from "@/lib/larare/confidence";
import type { ToolCall } from "@/lib/larare/conversation";
import type { CardAnswer } from "@/lib/larare/lessons";
import { outcomeOf, type Outcome } from "@/lib/larare/steps";
import { findQuestionById } from "@/lib/practice";
import { plainOptions } from "@/lib/question-layout";
import { useTheme } from "~/theme/theme";
import { Check, ChevronDown, ChevronUp, Minus, X } from "../icons";
import { Markdown } from "../markdown";
import { Options, QuestionBody } from "../question";
import { Card, Txt } from "../ui";
import { SYFTE } from "./open-question";

type Props = { call: Extract<ToolCall, { name: "stall_fraga" | "ovningsfraga" }>; pickedId: string | undefined; answer: CardAnswer };

function Note({ answer }: { answer: CardAnswer }) {
  if (answer.sakerhet === null) return null;
  return (
    <Txt variant="small" tone="inkMuted">
      Du valde: {confidenceLabel(answer.sakerhet)}
      {answer.tanke ? `\nSå tänkte du: ${answer.tanke}` : ""}
    </Txt>
  );
}

function Body({ call, pickedId, answer }: Props) {
  const { c } = useTheme();
  if (call.name === "stall_fraga") {
    const { fraga, typ, alternativ, ratt_index, forklaring } = call.input;
    return (
      <>
        <Markdown text={fraga} bold />
        {typ === "flerval" ? <Options options={alternativ} selected={answer.index} correctIndex={ratt_index ?? -1} /> : <Txt>{answer.text || "–"}</Txt>}
        <Note answer={answer} />
        {forklaring ? (
          <View style={{ borderRadius: 14, padding: 12, backgroundColor: c.mist }}>
            <Markdown text={forklaring} />
          </View>
        ) : null}
      </>
    );
  }
  const question = findQuestionById(pickedId ?? "");
  if (!question) return <Txt tone="inkMuted">Frågan finns inte längre i frågebanken.</Txt>;
  return (
    <>
      <QuestionBody question={question} />
      <Options options={question.options} plain={plainOptions(question.kind, question.options)} selected={answer.index} correctIndex={question.correctIndex} />
      <Note answer={answer} />
    </>
  );
}

/** En besvarad fråga bland de tidigare stegen. */
export function AnsweredQuestion(props: Props) {
  const { call } = props;
  return (
    <Card>
      <Txt variant="smallBold" tone="inkMuted">
        {call.name === "stall_fraga" ? SYFTE[call.input.syfte] : `Övningsfråga · ${call.input.delprov === "LAS" ? "LÄS" : call.input.delprov}`}
      </Txt>
      <Body {...props} />
    </Card>
  );
}

const HEADING: Record<Outcome, string> = { ratt: "Rätt!", fel: "Inte riktigt", "vet-inte": "Du visste inte", svarat: "Ditt svar" };

/** Överst i nästa steg: hur det gick, med hela frågan ett tryck bort. */
export function AnswerStrip(props: Props) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const { call, pickedId, answer } = props;
  const bank = call.name === "ovningsfraga" ? findQuestionById(pickedId ?? "") : undefined;
  const own = call.name === "stall_fraga" && call.input.typ === "flerval" ? call.input : null;
  const correct = bank?.correctIndex ?? own?.ratt_index ?? null;
  const options = bank?.options ?? own?.alternativ ?? [];
  const labels = bank ? (plainOptions(bank.kind, bank.options) ?? options) : options;
  const outcome = outcomeOf(answer, correct);
  const Icon = outcome === "ratt" || outcome === "svarat" ? Check : outcome === "fel" ? X : Minus;
  const Chevron = open ? ChevronUp : ChevronDown;
  const text = outcome === "svarat" ? answer.text : correct !== null ? `Rätt svar: ${labels[correct]}` : null;
  const marked = outcome === "ratt" || outcome === "fel";

  return (
    <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
      <Pressable
        role="button"
        aria-expanded={open}
        aria-label={`${HEADING[outcome]}${text ? `. ${text}` : ""}`}
        accessibilityHint="Visar hela frågan"
        onPress={() => setOpen(!open)}
        style={{ minHeight: 60, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}
      >
        <View
          style={{
            width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center",
            backgroundColor: outcome === "ratt" ? c.successInk : outcome === "fel" ? c.coralInk : c.mist,
          }}
        >
          <Icon size={17} strokeWidth={3} color={marked ? c.primaryForeground : c.inkSoft} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="bold">{HEADING[outcome]}</Txt>
          {text ? (
            <Txt variant="small" tone="inkSoft" numberOfLines={2}>
              {text}
            </Txt>
          ) : null}
        </View>
        <Chevron size={18} color={c.brand} />
      </Pressable>
      {open ? (
        <View style={{ gap: 12, padding: 16, borderTopWidth: 2, borderColor: c.line }}>
          <Body {...props} />
        </View>
      ) : null}
    </Card>
  );
}
