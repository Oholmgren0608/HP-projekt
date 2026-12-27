import { TextInput, View, Pressable } from "react-native";
import { FONT, useTheme } from "~/theme/theme";
import { ArrowUp } from "../icons";

/** Chattrutan: ett fält som växer, och en skicka-knapp. */
export function Composer({
  value,
  onChange,
  onSend,
  canSend,
  label,
  sendLabel = "Skicka",
  maxLength,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  canSend: boolean;
  label: string;
  sendLabel?: string;
  maxLength: number;
}) {
  const { c, dark } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, borderWidth: 2, borderColor: c.lineStrong, borderRadius: 22, padding: 6, backgroundColor: c.card }}>
      <TextInput
        aria-label={label}
        multiline
        value={value}
        onChangeText={onChange}
        maxLength={maxLength}
        placeholder={label}
        placeholderTextColor={c.inkMuted}
        selectionColor={c.brand}
        keyboardAppearance={dark ? "dark" : "light"}
        style={{ flex: 1, minHeight: 44, maxHeight: 140, paddingHorizontal: 10, paddingVertical: 10, fontFamily: FONT.body, fontSize: 16, color: c.ink }}
      />
      <Pressable
        role="button"
        aria-label={sendLabel}
        aria-disabled={!canSend}
        disabled={!canSend}
        onPress={onSend}
        style={{ width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: c.brand, opacity: canSend ? 1 : 0.5 }}
      >
        <ArrowUp size={22} color={c.primaryForeground} />
      </Pressable>
    </View>
  );
}
