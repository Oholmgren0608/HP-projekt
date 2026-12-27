import { Pressable, useWindowDimensions, View } from "react-native";
import { dtkFigureFor } from "@/lib/content/dtk-figures";
import { questionLayout } from "@/lib/question-layout";
import { useTheme } from "~/theme/theme";
import { DtkFigure } from "./dtk-figure";
import { Check, X } from "./icons";
import { Txt } from "./ui";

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

const box = (c: ReturnType<typeof useTheme>["c"]) => ({ borderWidth: 2, borderColor: c.line, borderRadius: 16, backgroundColor: c.paper, padding: 14, gap: 4 });

/** Frågan och underlaget i den ordning som passar delprovet. Orden är alltid bankens. */
export function QuestionBody({ question: { kind, passage, prompt } }: { question: { kind: string; passage?: string | null; prompt: string } }) {
  const { c } = useTheme();
  const layout = questionLayout(kind, passage);
  if (layout?.kind === "kva") {
    return (
      <>
        <Txt variant="smallBold" tone="inkMuted">
          {prompt}
        </Txt>
        {layout.given ? <Txt variant="question">{layout.given}</Txt> : null}
        {layout.quantities.map((quantity, i) => (
          <View key={i} style={box(c)}>
            <Txt variant="smallBold" tone="inkMuted">
              Kvantitet {i === 0 ? "I" : "II"}
            </Txt>
            <Txt variant="question">{quantity}</Txt>
          </View>
        ))}
      </>
    );
  }
  if (layout?.kind === "nog") {
    return (
      <>
        <Txt variant="question">{layout.question}</Txt>
        {layout.statements.map((statement, i) => (
          <View key={i} style={[box(c), { flexDirection: "row", gap: 10 }]}>
            <Txt variant="bold" tone="inkMuted">
              ({i + 1})
            </Txt>
            <Txt style={{ flex: 1 }}>{statement}</Txt>
          </View>
        ))}
        <Txt variant="bold">{prompt}</Txt>
      </>
    );
  }
  // Bilden har en egen ram, men en text ligger direkt på kortet.
  if (!passage || dtkFigureFor(passage)) {
    return (
      <>
        <Passage passage={passage} />
        <Txt variant="question">{prompt}</Txt>
      </>
    );
  }
  return (
    <>
      {passage.split(/\n\s*\n/).map((paragraph, i) => (
        <Txt key={i} selectable style={{ fontSize: 17, lineHeight: 27 }}>
          {paragraph}
        </Txt>
      ))}
      <Txt variant="question">{prompt}</Txt>
    </>
  );
}

/** Svarsalternativen. Med `correctIndex` visas rättningen och inget går att välja. */
export function Options({
  options,
  plain,
  selected,
  onSelect,
  correctIndex,
}: {
  options: string[];
  /** En enklare rubrik per alternativ (plainOptions). Alternativets egen text står alltid under. */
  plain?: readonly string[] | null;
  selected: number | null | undefined;
  onSelect?: (index: number) => void;
  correctIndex?: number;
}) {
  const { c } = useTheme();
  const review = correctIndex !== undefined;
  // Med stor text får märkningen inte plats bredvid alternativet.
  const stacked = useWindowDimensions().fontScale > 1.3;
  return (
    <View role={review ? "list" : "radiogroup"} aria-label="Svarsalternativ" style={{ gap: 10 }}>
      {options.map((option, i) => {
        const chosen = selected === i;
        const letter = String.fromCharCode(65 + i);
        const mark = !review ? (chosen ? c.brand : null) : i === correctIndex ? c.successInk : chosen ? c.coralInk : null;
        const status = !review ? "" : i === correctIndex ? (chosen ? "Ditt svar, rätt" : "Rätt svar") : chosen ? "Ditt svar, fel" : "";
        const Mark = i === correctIndex ? Check : X;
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
            <View style={{ flex: 1, flexDirection: stacked ? "column" : "row", alignItems: stacked ? "flex-start" : "center", gap: stacked ? 2 : 10 }}>
              <View style={stacked ? undefined : { flex: 1 }}>
                {plain ? <Txt variant="bold">{plain[i]}</Txt> : null}
                <Txt variant={plain ? "small" : "body"} tone={plain ? "inkMuted" : "ink"}>
                  {option}
                </Txt>
              </View>
              {status ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Mark size={16} strokeWidth={3} color={mark ?? c.ink} />
                  <Txt variant="smallBold" tone={i === correctIndex ? "successInk" : "coralInk"}>
                    {status.replace(/, .*/, "")}
                  </Txt>
                </View>
              ) : null}
            </View>
          </>
        );
        return review ? (
          <View key={i} accessible role="listitem" aria-label={`${letter}: ${plain ? `${plain[i]}, ` : ""}${option}${status ? `. ${status}` : ""}`} style={box}>
            {content}
          </View>
        ) : (
          <Pressable key={i} role="radio" aria-checked={chosen} aria-label={`${letter}: ${plain ? `${plain[i]}, ` : ""}${option}`} onPress={() => onSelect?.(i)} style={box}>
            {content}
          </Pressable>
        );
      })}
    </View>
  );
}
