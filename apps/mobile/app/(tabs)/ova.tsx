import { router } from "expo-router";
import { ChevronRight } from "~/components/icons";
import { Pressable, View } from "react-native";
import { PRACTICE_OPTIONS } from "@/lib/practice-options";
import { Card, Screen, Txt } from "~/components/ui";
import { useTheme } from "~/theme/theme";

export default function Practice() {
  const { c } = useTheme();
  return (
    <Screen>
      <View style={{ gap: 6 }}>
        <Txt variant="title">Öva</Txt>
        <Txt tone="inkSoft">Välj delprov. Det fungerar utan nät, och resultatet sparas.</Txt>
      </View>
      {PRACTICE_OPTIONS.map((option) => (
        <Pressable
          key={option.id}
          role="button"
          aria-label={`${option.label}: ${option.title}. ${option.description}`}
          onPress={() => router.push({ pathname: "/ova/[delprov]", params: { delprov: option.id } })}
        >
          {({ pressed }) => (
            <Card style={{ flexDirection: "row", alignItems: "center", paddingVertical: 14, backgroundColor: pressed ? c.accentSoft : c.card }}>
              <View style={{ width: 54, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: c.accentSoft }}>
                <Txt variant="smallBold" tone="brand" maxFontSizeMultiplier={1.3}>
                  {option.label}
                </Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="bold">{option.title}</Txt>
                <Txt variant="small" tone="inkSoft">
                  {option.description}
                </Txt>
              </View>
              <ChevronRight size={20} color={c.inkMuted} />
            </Card>
          )}
        </Pressable>
      ))}
    </Screen>
  );
}
