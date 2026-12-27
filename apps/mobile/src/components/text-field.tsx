import { TextInput, View, type TextInputProps } from "react-native";
import { FONT, useTheme } from "~/theme/theme";
import { Txt } from "./ui";

export function TextField({ label, ...props }: TextInputProps & { label: string }) {
  const { c, dark } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="smallBold" aria-hidden>
        {label}
      </Txt>
      <TextInput
        aria-label={label}
        placeholderTextColor={c.inkMuted}
        selectionColor={c.brand}
        keyboardAppearance={dark ? "dark" : "light"}
        {...props}
        style={{
          minHeight: 48,
          borderWidth: 2,
          borderColor: c.lineStrong,
          borderRadius: 14,
          paddingHorizontal: 14,
          paddingVertical: 10,
          fontFamily: FONT.body,
          fontSize: 16,
          color: c.ink,
          backgroundColor: c.card,
        }}
      />
    </View>
  );
}
