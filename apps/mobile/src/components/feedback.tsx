import { useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { calcLines, groupExplanation, solutionSections, type ExplanationPart } from "@/lib/explanation";
import type { ChoiceQuestion } from "@/lib/practice";
import { SUBTESTS } from "@/lib/subtests";
import { partsOf } from "~/lib/explanations";
import { useTheme } from "~/theme/theme";
import { ChevronDown, ChevronUp } from "./icons";
import { Card, styles, Txt } from "./ui";

const letter = (index: number) => String.fromCharCode(65 + index);

function Part({ part }: { part: ExplanationPart }) {
  const { c } = useTheme();
  if (part.role === "calc") {
    return (
      <View style={{ borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, gap: 2, backgroundColor: c.mist }}>
        {calcLines(part.text).map((line, i) => (
          <Txt key={i} variant="bold" selectable style={{ fontSize: 17, lineHeight: 26, paddingLeft: /^[=≈]/.test(line) ? 14 : 0 }}>
            {line}
          </Txt>
        ))}
      </View>
    );
  }
  if (part.role === "example") {
    return (
      <View style={{ borderLeftWidth: 3, borderColor: c.lineStrong, paddingLeft: 12 }}>
        <Txt tone="inkSoft" selectable>
          {part.text}
        </Txt>
      </View>
    );
  }
  return (
    <Txt variant={part.role === "conclusion" ? "bold" : "body"} selectable>
      {part.text}
    </Txt>
  );
}

function Parts({ parts }: { parts: ExplanationPart[] }) {
  return parts.map((part, i) => <Part key={i} part={part} />);
}

function Divided({ children }: { children: React.ReactNode }) {
  const { c } = useTheme();
  return <View style={{ borderTopWidth: 2, borderColor: c.line, paddingTop: 14, gap: 10 }}>{children}</View>;
}

function Others({ title, parts }: { title: string; parts: ExplanationPart[] }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <Divided>
      <Pressable
        role="button"
        aria-expanded={open}
        onPress={() => setOpen((v) => !v)}
        style={[styles.between, { minHeight: 44, flexWrap: "nowrap" }]}
      >
        <Txt variant="bold" style={{ flex: 1 }}>
          {title}
        </Txt>
        <Chevron size={20} color={c.inkMuted} />
      </Pressable>
      {open
        ? parts.map((part, i) => (
            <View key={i} style={{ gap: 2 }}>
              {part.options.length > 0 ? (
                <Txt variant="smallBold" tone="inkMuted">
                  {part.options.map(letter).join(", ")}
                </Txt>
              ) : null}
              <Part part={part} />
            </View>
          ))
        : null}
    </Divided>
  );
}

/** Rättningen: rätt eller fel, lösningen, varför det egna svaret var fel och sist de andra alternativen. */
export function Feedback({
  question,
  chosen,
  revealOnly = false,
  onShown,
}: {
  question: ChoiceQuestion;
  chosen: number | null | undefined;
  /** Svaret visas utan att eleven har svarat (repetitionen). */
  revealOnly?: boolean;
  /** Anropas en gång med rättningens läge i skärmens spalt. */
  onShown?: (y: number) => void;
}) {
  const { c } = useTheme();
  const shown = useRef(false);
  const { correctIndex, options, kind } = question;
  const parts = partsOf(question);
  const { solution, chosen: mine, others } = groupExplanation(parts, chosen);
  const right = chosen === correctIndex;
  const answer = `Rätt svar är ${letter(correctIndex)}`;
  const verdict = right ? "Rätt!" : revealOnly ? answer : chosen == null ? `Obesvarad. ${answer}` : `Fel. ${answer}`;
  const tone = right ? "successInk" : revealOnly || chosen == null ? "ink" : "coralInk";
  const heading = SUBTESTS.find((s) => s.kind === kind)?.block === "kvant" ? "Så löser du den" : `Därför är ${letter(correctIndex)} rätt`;

  return (
    <View
      onLayout={({ nativeEvent }) => {
        if (shown.current) return;
        shown.current = true;
        onShown?.(nativeEvent.layout.y);
      }}
    >
      <Card style={{ gap: 14 }}>
        <View style={{ gap: 2 }}>
          <Txt variant="heading" role="status" aria-live="polite" tone={tone}>
            {verdict}
          </Txt>
          {right ? null : <Txt variant="bold">{options[correctIndex]}</Txt>}
        </View>
        <Txt variant="bold" role="heading">
          {heading}
        </Txt>
        {solutionSections(kind, solution).map((section, i) =>
          section.title ? (
            <View key={i} style={{ borderWidth: 2, borderColor: c.line, borderRadius: 14, padding: 12, gap: 10 }}>
              <View style={styles.between}>
                <Txt variant="bold">{section.title}</Txt>
                {section.enough === null ? null : (
                  <View style={{ borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: section.enough ? c.accentSoft : c.mist }}>
                    <Txt variant="smallBold" tone={section.enough ? "brand" : "inkSoft"}>
                      {section.enough ? "Räcker" : "Räcker inte"}
                    </Txt>
                  </View>
                )}
              </View>
              <Parts parts={section.parts} />
            </View>
          ) : (
            <Parts key={i} parts={section.parts} />
          ),
        )}
        {mine.length > 0 && chosen != null ? (
          <Divided>
            <Txt variant="bold" role="heading">
              Varför inte {letter(chosen)}?
            </Txt>
            <Parts parts={mine} />
          </Divided>
        ) : null}
        {others.length > 0 ? <Others title={mine.length > 0 ? "De andra alternativen" : "Varför inte de andra?"} parts={others} /> : null}
      </Card>
    </View>
  );
}
