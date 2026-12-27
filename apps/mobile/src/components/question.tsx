import { Pressable, useWindowDimensions, View } from "react-native";
import { dtkFigureFor } from "@/lib/content/dtk-figures";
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
              <Txt style={stacked ? undefined : { flex: 1 }}>{option}</Txt>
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
