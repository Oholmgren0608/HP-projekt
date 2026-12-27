import { Pressable, View } from "react-native";
import { dtkFigureFor } from "@/lib/content/dtk-figures";
import { kindBadge, type ChoiceQuestion } from "@/lib/practice";
import { useTheme } from "~/theme/theme";
import { DtkFigure } from "./dtk-figure";
import { Card, styles, Txt } from "./ui";

/** Frågans underlag: figuren om texten har en, annars texten. */
export function Passage({ passage }: { passage?: string | null }) {
  const { c } = useTheme();
  if (!passage) return null;
  const figure = dtkFigureFor(passage);
  if (figure) return <DtkFigure figure={figure} />;
  return (
    <View style={{ borderWidth: 2, borderColor: c.line, borderRadius: 18, backgroundColor: c.card, padding: 16, gap: 12 }}>
      {passage.split(/\n\s*\n/).map((paragraph, i) => (
        <Txt key={i} selectable style={{ fontSize: 17, lineHeight: 27 }}>
          {paragraph}
        </Txt>
      ))}
    </View>
  );
}

/** Svarsalternativen. Med `correctIndex` visas rättningen och inget går att välja. */
export function Options({
  options,
  selected,
  onSelect,
  correctIndex,
}: {
  options: string[];
  selected: number | null | undefined;
  onSelect?: (index: number) => void;
  correctIndex?: number;
}) {
  const { c } = useTheme();
  const review = correctIndex !== undefined;
  return (
    <View role={review ? "list" : "radiogroup"} aria-label="Svarsalternativ" style={{ gap: 10 }}>
      {options.map((option, i) => {
        const chosen = selected === i;
        const letter = String.fromCharCode(65 + i);
        const mark = !review ? (chosen ? c.brand : null) : i === correctIndex ? c.successInk : chosen ? c.coralInk : null;
        const status = !review ? "" : i === correctIndex ? (chosen ? "Ditt svar, rätt" : "Rätt svar") : chosen ? "Ditt svar, fel" : "";
        const box = {
          minHeight: 52,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingHorizontal: 14,
          paddingVertical: 11,
          borderWidth: 2,
          borderRadius: 16,
          borderColor: mark ?? c.lineStrong,
          backgroundColor: !review && chosen ? c.accentSoft : c.card,
        } as const;
        const content = (
          <>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                borderWidth: 2,
                borderColor: mark ?? c.lineStrong,
                backgroundColor: mark ?? "transparent",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Txt variant="smallBold" maxFontSizeMultiplier={1.3} style={{ lineHeight: 18, color: mark ? c.primaryForeground : c.inkMuted }}>
                {letter}
              </Txt>
            </View>
            <Txt style={{ flex: 1 }}>{option}</Txt>
            {status ? (
              <Txt variant="smallBold" tone={i === correctIndex ? "successInk" : "coralInk"}>
                {status.replace(", rätt", "").replace(", fel", "")}
              </Txt>
            ) : null}
          </>
        );
        return review ? (
          <View key={i} accessible role="listitem" aria-label={`${letter}: ${option}${status ? `. ${status}` : ""}`} style={box}>
            {content}
          </View>
        ) : (
          <Pressable key={i} role="radio" aria-checked={chosen} aria-label={`${letter}: ${option}`} onPress={() => onSelect?.(i)} style={box}>
            {content}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Rätt eller fel, med förklaringen. */
export function Verdict({ question, chosen }: { question: ChoiceQuestion; chosen: number | undefined }) {
  const { c } = useTheme();
  const right = chosen === question.correctIndex;
  const letter = String.fromCharCode(65 + question.correctIndex);
  return (
    <View role="status" style={{ borderRadius: 16, padding: 16, gap: 6, backgroundColor: right ? c.successSoft : c.coralSoft }}>
      <Txt variant="bold" tone={right ? "successInk" : "coralInk"}>
        {right ? "Rätt svar!" : chosen === undefined ? `Obesvarad. Rätt svar är ${letter}.` : `Fel. Rätt svar är ${letter}.`}
      </Txt>
      <Txt selectable>{question.explain}</Txt>
    </View>
  );
}

/** Alla frågor med svar och förklaringar efter ett pass. */
export function ReviewList({ questions, answers }: { questions: ChoiceQuestion[]; answers: Record<string, number> }) {
  return (
    <View style={{ gap: 16 }}>
      {questions.map((q, i) => {
        const chosen = answers[q.id];
        const right = chosen === q.correctIndex;
        // Frågor i rad om samma text: texten visas bara en gång.
        const repeated = i > 0 && q.passage !== undefined && questions[i - 1].passage === q.passage;
        return (
          <Card key={q.id}>
            <View style={styles.between}>
              <Txt variant="smallBold" tone="inkMuted">
                {i + 1}. {kindBadge(q.kind)}
              </Txt>
              <Txt variant="smallBold" tone={right ? "successInk" : chosen === undefined ? "inkMuted" : "coralInk"}>
                {right ? "Rätt" : chosen === undefined ? "Obesvarad" : "Fel"}
              </Txt>
            </View>
            {repeated ? (
              <Txt variant="small" tone="inkMuted">
                Samma underlag som frågan ovanför.
              </Txt>
            ) : (
              <Passage passage={q.passage} />
            )}
            <Txt variant="question">{q.prompt}</Txt>
            <Options options={q.options} selected={chosen} correctIndex={q.correctIndex} />
            <Verdict question={q} chosen={chosen} />
          </Card>
        );
      })}
    </View>
  );
}
