import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useTheme } from "~/theme/theme";
import { ChevronDown, ChevronUp } from "../icons";
import { Txt } from "../ui";

/** Rutan i chattfältets plats: går att fälla ihop så att samtalet syns. Den krymper så att knappen syns ovanför tangentbordet. */
export function Dock({ label, children, footer }: { label: string; children: ReactNode; footer: ReactNode }) {
  const { c } = useTheme();
  const { height } = useWindowDimensions();
  const [open, setOpen] = useState(true);
  const Chevron = open ? ChevronDown : ChevronUp;
  return (
    <View role="region" aria-label={label} style={{ flexShrink: 1, borderWidth: 2, borderColor: c.lineStrong, borderRadius: 22, backgroundColor: c.card, overflow: "hidden" }}>
      <Pressable
        role="button"
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 16 }}
      >
        <Txt variant="smallBold" tone="inkMuted" style={{ flexShrink: 1 }}>
          {label}
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Txt variant="smallBold" tone="brand">
            {open ? "Fäll ihop" : "Visa"}
          </Txt>
          <Chevron size={16} color={c.brand} />
        </View>
      </Pressable>
      <View style={{ flexShrink: 1, display: open ? "flex" : "none" }}>
        <ScrollView style={{ flexGrow: 0, flexShrink: 1, maxHeight: height * 0.42 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 12 }}>
          {children}
        </ScrollView>
        <View style={{ borderTopWidth: 2, borderColor: c.line, padding: 12 }}>{footer}</View>
      </View>
    </View>
  );
}
