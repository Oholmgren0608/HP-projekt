import { useRef, useState, type RefObject } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import { isDrawing, isInvalid, textOf, toolCallsOf, type ToolCall } from "@/lib/larare/conversation";
import { openQuestions } from "@/lib/larare/lesson-list";
import type { CardAnswer, Lesson } from "@/lib/larare/lessons";
import { MAX_USER_TEXT_CHARS } from "@/lib/larare/request";
import type { LarareMessage, StallFragaInput, StudieplanInput } from "@/lib/larare/types";
import { useLesson } from "@/lib/larare/use-lesson";
import { dtkFigureFor } from "@/lib/content/dtk-figures";
import { findQuestionById } from "@/lib/practice";
import { useTheme } from "~/theme/theme";
import { DrawingCard } from "../drawing-card";
import { Route } from "../icons";
import { Markdown } from "../markdown";
import { Options, Passage } from "../question";
import { Button, Card, Notice, styles, Txt } from "../ui";
import { Composer } from "./composer";
import { PlanDock, PlanMap, PlanProposal } from "./plan-parts";
import { QuestionDock } from "./question-dock";
import { Sheet } from "./sheet";

const SYFTE: Record<StallFragaInput["syfte"], string> = { gissa: "Gissa först", kontroll: "Kontrollfråga", kartlaggning: "Var står du?" };

type OpenCard = RefObject<React.ComponentRef<typeof View> | null>;

/** En lektion. Dolda lektioner ligger kvar så att ett pågående svar inte avbryts. */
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
  const { busy, streaming, error, draft, setDraft, questions, waiting, lastIsUser, retry } = conversation;
  const [planOpen, setPlanOpen] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const content = useRef<React.ComponentRef<typeof View>>(null);
  const openCard: OpenCard = useRef(null);
  const height = useRef(0);
  /** Följ med nedåt så länge eleven inte har rullat upp för att läsa. */
  const follow = useRef(true);

  function keepUp() {
    if (!follow.current) return;
    const card = openCard.current;
    if (!card || !content.current) return scroll.current?.scrollToEnd({ animated: false });
    // En uppgift med lång text läses uppifrån; annars följer vi med längst ner.
    card.measureLayout(content.current, (_x, y, _w, h) => {
      if (h > height.current) scroll.current?.scrollTo({ y: y + 4, animated: false });
      else scroll.current?.scrollToEnd({ animated: false });
    });
  }

  return (
    <View style={{ flex: 1, display: visible ? "flex" : "none" }}>
      {lesson.plan ? (
        <>
          <View style={{ alignItems: "flex-end", paddingHorizontal: 12 }}>
            <Button kind="plain" label="Lektionens plan" icon={Route} onPress={() => setPlanOpen(true)} />
          </View>
          <Sheet open={planOpen} onClose={() => setPlanOpen(false)} title="Lektionens plan">
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              <PlanMap plan={lesson.plan} />
            </ScrollView>
          </Sheet>
        </>
      ) : null}
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onLayout={(e) => {
          height.current = e.nativeEvent.layout.height;
          keepUp();
        }}
        onContentSizeChange={keepUp}
        onScrollBeginDrag={() => {
          follow.current = false;
        }}
        onScroll={({ nativeEvent: n }) => {
          if (n.contentSize.height - n.contentOffset.y - n.layoutMeasurement.height < 80) follow.current = true;
        }}
        contentContainerStyle={{ padding: 16 }}
      >
        <View ref={content} collapsable={false} style={[styles.column, { gap: 20 }]}>
          {lesson.messages.map((message, i) => (
            <Message key={i} message={message} lesson={lesson} openCard={openCard} onOpenPlan={onOpenPlan} />
          ))}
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
        </View>
      </ScrollView>
      <View style={{ flexShrink: 1, paddingHorizontal: 12, paddingBottom: 8 }}>
        <View style={[styles.column, { flexShrink: 1, gap: 6 }]}>
          {waiting ? (
            <Pending
              key={questions[0].id}
              call={questions[0]}
              lesson={lesson}
              left={questions.length}
              bankReady={bankReady}
              hasPlan={hasPlan}
              onAnswer={(id, answer) => {
                follow.current = true;
                conversation.answerCard(id, answer);
              }}
            />
          ) : (
            <Composer
              value={draft}
              onChange={setDraft}
              onSend={() => {
                follow.current = true;
                conversation.sendText();
              }}
              canSend={!busy && draft.trim().length > 0}
              label="Skriv till Sherpan"
              maxLength={MAX_USER_TEXT_CHARS}
            />
          )}
          <Txt variant="small" tone="inkMuted" style={{ textAlign: "center" }}>
            AI-lärare, kan ha fel.{kvar !== null ? ` ${kvar} svar kvar i dag.` : ""}
          </Txt>
        </View>
      </View>
    </View>
  );
}

/** Frågan som väntar, i chattrutans plats. */
function Pending({ call, lesson, left, bankReady, hasPlan, onAnswer }: {
  call: ToolCall;
  lesson: Lesson;
  left: number;
  bankReady: boolean;
  hasPlan: boolean;
  onAnswer: (callId: string, answer: CardAnswer) => void;
}) {
  const more = left > 1 ? ` · ${left - 1} till efter den här` : "";
  if (call.name === "stall_fraga") {
    return (
      <QuestionDock label={SYFTE[call.input.syfte] + more} options={call.input.typ === "flerval" ? call.input.alternativ : null} onAnswer={(a) => onAnswer(call.id, a)}>
        <Markdown text={call.input.fraga} bold />
      </QuestionDock>
    );
  }
  if (call.name === "studieplan") return <PlanDock replaces={hasPlan} onAnswer={(a) => onAnswer(call.id, a)} />;
  const question = call.name === "ovningsfraga" ? findQuestionById(lesson.picked[call.id] ?? "") : null;
  if (!question) {
    return (
      <Notice tone="plain">
        <Txt>{bankReady ? "Frågan finns inte längre i frågebanken." : "Laddar frågan …"}</Txt>
        {bankReady ? <Button label="Fortsätt utan den" onPress={() => onAnswer(call.id, { index: null, text: "", sakerhet: null })} /> : null}
      </Notice>
    );
  }
  return (
    <QuestionDock
      label={`Övningsfråga · ${question.kind.toUpperCase()}${more}`}
      options={question.options}
      readFirst={(question.passage?.length ?? 0) > 150 || dtkFigureFor(question.passage ?? "") !== null}
      onAnswer={(a) => onAnswer(call.id, a)}
    >
      <Txt variant="bold">{question.prompt}</Txt>
    </QuestionDock>
  );
}

function AnswerNote({ answer }: { answer: CardAnswer }) {
  return (
    <Txt variant="small" tone="inkMuted">
      {answer.sakerhet === null ? 'Du valde "vet inte".' : `Din säkerhet: ${answer.sakerhet} %`}
      {answer.tanke ? `\nSå tänkte du: ${answer.tanke}` : ""}
    </Txt>
  );
}

function Message({ message, lesson, openCard, onOpenPlan }: { message: LarareMessage; lesson: Lesson; openCard: OpenCard; onOpenPlan: () => void }) {
  const { c } = useTheme();
  if (message.role === "user") {
    const text = textOf(message);
    if (!text) return null; // bara verktygssvar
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
        return answer ? (
          <Card key={call.id}>
            <Txt variant="smallBold" tone="inkMuted">
              {SYFTE[call.input.syfte]}
            </Txt>
            <Markdown text={call.input.fraga} bold />
            {call.input.typ === "flerval" ? (
              <Options options={call.input.alternativ} selected={answer.index} correctIndex={call.input.ratt_index ?? -1} />
            ) : (
              <Txt>{answer.text || "–"}</Txt>
            )}
            <AnswerNote answer={answer} />
            {call.input.forklaring ? (
              <View style={{ borderRadius: 14, padding: 12, backgroundColor: c.mist }}>
                <Markdown text={call.input.forklaring} />
              </View>
            ) : null}
          </Card>
        ) : null;
      case "ovningsfraga": {
        const question = findQuestionById(lesson.picked[call.id] ?? "");
        if (!question) return null;
        return (
          <View key={call.id} ref={answer ? undefined : openCard} collapsable={false}>
            <Card>
              <Txt variant="smallBold" tone="inkMuted">
                Övningsfråga · {question.kind.toUpperCase()}
              </Txt>
              {call.input.anledning ? (
                <Txt variant="small" tone="inkMuted">
                  {call.input.anledning}
                </Txt>
              ) : null}
              <Passage passage={question.passage} />
              {answer ? (
                <>
                  <Txt variant="bold">{question.prompt}</Txt>
                  <Options options={question.options} selected={answer.index} correctIndex={question.correctIndex} />
                  <AnswerNote answer={answer} />
                </>
              ) : null}
            </Card>
          </View>
        );
      }
      case "studieplan":
        // Ett förslag med omöjliga datum gick tillbaka till Sherpan och visas inte.
        if (!answer && !openQuestions(lesson).some((q) => q.id === call.id)) return null;
        return (
          <View key={call.id} ref={answer ? undefined : openCard} collapsable={false}>
            <PlanProposal plan={call.input} answer={answer} onOpenPlan={onOpenPlan} />
          </View>
        );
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
