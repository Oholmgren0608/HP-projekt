import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View, type ScrollViewInstance } from "react-native";
import { cardAnswerId, isDrawing, isInvalid, textOf, toolCallsOf, type ToolCall } from "@/lib/larare/conversation";
import { openQuestions } from "@/lib/larare/lesson-list";
import type { Lesson } from "@/lib/larare/lessons";
import { MAX_USER_TEXT_CHARS } from "@/lib/larare/request";
import { lessonSteps } from "@/lib/larare/steps";
import type { LarareMessage, LektionsplanInput, StudieplanInput } from "@/lib/larare/types";
import { useLesson } from "@/lib/larare/use-lesson";
import { useTheme } from "~/theme/theme";
import { DrawingCard } from "../drawing-card";
import { ChevronDown, ChevronUp } from "../icons";
import { Markdown } from "../markdown";
import { Button, Notice, styles, Txt } from "../ui";
import { AnsweredQuestion, AnswerStrip } from "./answered-question";
import { Composer } from "./composer";
import { OpenQuestion } from "./open-question";
import { PlanDock, PlanMap, PlanProposal } from "./plan-parts";
import { Sheet } from "./sheet";

const QUICK = ["Fortsätt", "Förklara enklare"];

function callsIn(messages: readonly LarareMessage[]): ToolCall[] {
  return messages.flatMap((m) => (typeof m.content === "string" ? [] : toolCallsOf(m.content))).filter((c): c is ToolCall => !isInvalid(c));
}

/** En lektion, ett steg i taget. Dolda lektioner ligger kvar så att ett pågående svar inte avbryts. */
export function LessonView({ lesson, visible, bankReady, onChange, kvar, onKvar, hasPlan, onSavePlan, onOpenPlan, maySend }: {
  lesson: Lesson;
  visible: boolean;
  bankReady: boolean;
  onChange: (lesson: Lesson) => void;
  kvar: number | null;
  onKvar: (kvar: number) => void;
  hasPlan: boolean;
  onSavePlan: (plan: StudieplanInput) => void;
  onOpenPlan: () => void;
  /** Gäller godkännandet fortfarande? */
  maySend: () => boolean;
}) {
  const conversation = useLesson({ lesson, onChange, onKvar, onSavePlan, maySend });
  const { busy, streaming, error, draft, setDraft, questions, waiting, open, helped, lastIsUser, retry } = conversation;
  const [planOpen, setPlanOpen] = useState(false);
  /** Steget som de tidigare stegen öppnades från; ett nytt steg stänger dem. */
  const [historyAt, setHistoryAt] = useState<number | null>(null);
  /** Frågan som eleven skriver till Sherpan om i stället för att svara. */
  const [askingAbout, setAskingAbout] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  const steps = lessonSteps(lesson);
  const step = steps[steps.length - 1] ?? { start: 0, svar: [] };
  const showHistory = historyAt === step.start && step.start > 0;
  const question = open?.name === "stall_fraga" || open?.name === "ovningsfraga" ? open : null;
  const asking = waiting && question !== null && askingAbout === question.id;
  const answered = callsIn(lesson.messages.slice(0, step.start)).filter((c) => step.svar.includes(c.id));

  // Ett nytt steg läses uppifrån.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [step.start]);

  const messages = (from: number, to?: number) =>
    lesson.messages.slice(from, to).map((message, i) => <Message key={from + i} message={message} lesson={lesson} onOpenPlan={onOpenPlan} />);

  return (
    <View style={{ flex: 1, display: visible ? "flex" : "none" }}>
      {lesson.plan ? (
        <>
          <LessonProgress plan={lesson.plan} onOpen={() => setPlanOpen(true)} />
          <Sheet open={planOpen} onClose={() => setPlanOpen(false)} title="Lektionens plan">
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              <PlanMap plan={lesson.plan} />
            </ScrollView>
          </Sheet>
        </>
      ) : null}
      <ScrollView ref={scroll} style={{ flex: 1 }} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16 }}>
        <View style={[styles.column, { gap: 18 }]}>
          {step.start > 0 ? (
            <Button
              kind="plain"
              label={showHistory ? "Dölj tidigare steg" : "Visa tidigare steg"}
              icon={showHistory ? ChevronDown : ChevronUp}
              onPress={() => setHistoryAt(showHistory ? null : step.start)}
              style={{ alignSelf: "flex-start" }}
            />
          ) : null}
          {showHistory
            ? messages(0, step.start)
            : answered.map((call) =>
                call.name === "stall_fraga" || call.name === "ovningsfraga" ? (
                  <AnswerStrip key={call.id} call={call} pickedId={lesson.picked[call.id]} answer={lesson.answers[call.id]} />
                ) : null,
              )}
          {messages(step.start)}
          {busy ? (
            streaming ? (
              <Markdown text={streaming} />
            ) : (
              <Txt variant="small" tone="inkMuted" role="status">
                Sherpan tänker …
              </Txt>
            )
          ) : null}
          {error || (lastIsUser && !busy) ? (
            <Notice tone="plain">
              <Txt role="alert">{error ?? "Sherpan hann inte svara."}</Txt>
              {lastIsUser && !busy ? <Button label="Försök igen" onPress={retry} /> : null}
            </Notice>
          ) : null}
          {question ? (
            <OpenQuestion
              key={question.id}
              call={question}
              pickedId={lesson.picked[question.id]}
              left={Math.max(1, questions.length)}
              bankReady={bankReady}
              helped={helped}
              onAnswer={(answer) => conversation.answerCard(question.id, answer)}
              onHelp={() => conversation.askHelp(question.id)}
              onChosen={() => scroll.current?.scrollToEnd({ animated: true })}
            />
          ) : null}
        </View>
      </ScrollView>
      <View style={{ flexShrink: 1, paddingHorizontal: 12, paddingBottom: 8 }}>
        <View style={[styles.column, { flexShrink: 1, gap: 6 }]}>
          {open?.name === "studieplan" ? (
            <PlanDock replaces={hasPlan} onAnswer={(answer) => conversation.answerCard(open.id, answer)} />
          ) : question && waiting && !asking ? null : (
            <>
              {!busy && !waiting && !helped && !lastIsUser && lesson.mode !== "planering" ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {QUICK.map((text) => (
                    <Button key={text} label={text} onPress={() => conversation.sendText(text)} />
                  ))}
                </View>
              ) : null}
              <Composer
                value={draft}
                onChange={setDraft}
                onSend={() => (asking ? conversation.askHelp(question.id, draft) : conversation.sendText())}
                canSend={!busy && !lastIsUser && draft.trim().length > 0}
                label={asking ? "Vad undrar du om uppgiften?" : "Skriv till Sherpan"}
                maxLength={MAX_USER_TEXT_CHARS}
              />
            </>
          )}
          {question && waiting ? (
            <Button
              kind="plain"
              label={asking ? "Tillbaka till frågan" : "Fråga Sherpan om uppgiften"}
              onPress={() => setAskingAbout(asking ? null : question.id)}
              style={{ alignSelf: "center" }}
            />
          ) : null}
          <Txt variant="small" tone="inkMuted" style={{ textAlign: "center" }}>
            AI-lärare, kan ha fel.{kvar !== null ? ` ${kvar} svar kvar i dag.` : ""}
          </Txt>
        </View>
      </View>
    </View>
  );
}

/** Var i lektionen eleven är. Ett tryck visar hela planen. */
function LessonProgress({ plan, onOpen }: { plan: LektionsplanInput; onOpen: () => void }) {
  const { c } = useTheme();
  const { steg, aktuellt_steg } = plan;
  const text = aktuellt_steg >= steg.length ? "Alla steg klara" : `Steg ${aktuellt_steg + 1} av ${steg.length}: ${steg[aktuellt_steg]}`;
  return (
    <Pressable role="button" aria-label={`${text}. Visa planen`} onPress={onOpen} style={{ minHeight: 48, justifyContent: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 8 }}>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {steg.map((s, i) => (
          <View key={`${i}-${s}`} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i <= aktuellt_steg ? c.gold : c.line, opacity: i === aktuellt_steg ? 0.45 : 1 }} />
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Txt variant="small" tone="inkSoft" numberOfLines={1} style={{ flex: 1 }}>
          {text}
        </Txt>
        <Txt variant="smallBold" tone="brand">
          Visa planen
        </Txt>
      </View>
    </Pressable>
  );
}

function Message({ message, lesson, onOpenPlan }: { message: LarareMessage; lesson: Lesson; onOpenPlan: () => void }) {
  const { c } = useTheme();
  if (message.role === "user") {
    const text = textOf(message);
    if (!text || cardAnswerId(message)) return null; // verktygssvar och svar på kort
    return (
      <View style={{ alignSelf: "flex-end", maxWidth: "88%", borderRadius: 18, backgroundColor: c.accentSoft, paddingHorizontal: 16, paddingVertical: 10 }}>
        <Txt selectable>{text}</Txt>
      </View>
    );
  }
  if (typeof message.content === "string") return <Markdown text={message.content} />;
  return message.content.map((block, i) => {
    if (block.type === "text") return block.text.trim() ? <Markdown key={i} text={block.text} /> : null;
    if (block.type !== "tool_use") return null;
    const [call] = toolCallsOf([block]);
    if (!call || isInvalid(call)) return null;
    if (isDrawing(call)) return <DrawingCard key={call.id} name={call.name} input={block.input} />;
    const answer = lesson.answers[call.id];
    switch (call.name) {
      case "stall_fraga":
      case "ovningsfraga":
        return answer ? <AnsweredQuestion key={call.id} call={call} pickedId={lesson.picked[call.id]} answer={answer} /> : null;
      case "studieplan":
        // Ett förslag med omöjliga datum gick tillbaka till Sherpan och visas inte.
        if (!answer && !openQuestions(lesson).some((q) => q.id === call.id)) return null;
        return <PlanProposal key={call.id} plan={call.input} answer={answer} onOpenPlan={onOpenPlan} />;
      case "spara_kunskap":
        return (
          <Txt key={call.id} variant="small" tone="inkMuted">
            Sherpan noterade: {call.input.pastaende}
          </Txt>
        );
      default:
        return null;
    }
  });
}
