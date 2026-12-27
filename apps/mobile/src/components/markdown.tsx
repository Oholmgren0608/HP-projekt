import { memo } from "react";
import { Text, View } from "react-native";
import { parseInline, parseMarkdown } from "@/lib/larare/markdown";
import { FONT, useTheme } from "~/theme/theme";
import { Txt } from "./ui";

function Inline({ text }: { text: string }) {
  const { c } = useTheme();
  return parseInline(text).map((part, i) =>
    part.kind === "text" ? (
      part.text
    ) : (
      <Text
        key={i}
        style={
          part.kind === "strong"
            ? { fontFamily: FONT.bold }
            : part.kind === "em"
              ? { fontStyle: "italic" }
              : { backgroundColor: c.mist, fontFamily: FONT.bold }
        }
      >
        {part.text}
      </Text>
    ),
  );
}

/** Sherpans text. memo: samtalet ritas om för varje bit som strömmar in, men tidigare svar är oförändrade. */
export const Markdown = memo(function Markdown({ text, bold = false }: { text: string; bold?: boolean }) {
  const variant = bold ? "bold" : "body";
  return (
    <View style={{ gap: 12 }}>
      {parseMarkdown(text).map((block, i) => {
        if (block.kind === "h") {
          return (
            <Txt key={i} variant="bold" role="heading" selectable>
              <Inline text={block.text} />
            </Txt>
          );
        }
        if (block.kind === "p") {
          return (
            <Txt key={i} variant={variant} selectable>
              <Inline text={block.lines.join("\n")} />
            </Txt>
          );
        }
        return (
          <View key={i} style={{ gap: 4 }}>
            {block.items.map((item, j) => (
              <View key={j} style={{ flexDirection: "row", gap: 8 }}>
                <Txt variant={variant} style={{ minWidth: 18, textAlign: "right" }}>
                  {block.kind === "ol" ? `${j + 1}.` : "•"}
                </Txt>
                <Txt variant={variant} selectable style={{ flex: 1 }}>
                  <Inline text={item} />
                </Txt>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
});
