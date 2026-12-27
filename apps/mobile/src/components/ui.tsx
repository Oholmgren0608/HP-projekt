import type { LucideIcon } from "~/components/icons";
import type { ReactNode, Ref } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
  type ScrollViewProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FONT, useTheme } from "~/theme/theme";

const VARIANTS = {
  title: { fontFamily: FONT.display, fontSize: 30, lineHeight: 36 },
  heading: { fontFamily: FONT.display, fontSize: 20, lineHeight: 26 },
  question: { fontFamily: FONT.bold, fontSize: 18, lineHeight: 26 },
  body: { fontFamily: FONT.body, fontSize: 16, lineHeight: 24 },
  bold: { fontFamily: FONT.bold, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: FONT.body, fontSize: 14, lineHeight: 20 },
  smallBold: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 20 },
} satisfies Record<string, TextStyle>;

export type Tone = "ink" | "inkSoft" | "inkMuted" | "brand" | "successInk" | "coralInk" | "energyInk" | "primaryForeground";

/** Nunito drar ihop "°/" så att 360°/60 ser ut som procent. Ett hårfint mellanrum håller isär dem. */
export function Txt({
  variant = "body",
  tone = "ink",
  style,
  children,
  ...props
}: TextProps & { variant?: keyof typeof VARIANTS; tone?: Tone }) {
  const { c } = useTheme();
  const heading = variant === "title" || variant === "heading";
  return (
    <Text role={heading ? "heading" : undefined} {...props} style={[VARIANTS[variant], { color: c[tone] }, style]}>
      {typeof children === "string" ? children.replaceAll("°/", "°\u200a/") : children}
    </Text>
  );
}

/** Innehållets största bredd på iPad. */
const MAX_WIDTH = 720;

export function Screen({
  children,
  bottom,
  ref,
  ...props
}: ScrollViewProps & { children: ReactNode; /** Fast rad längst ned. */ bottom?: ReactNode; ref?: Ref<ScrollViewInstance> }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const sides = { paddingLeft: Math.max(16, insets.left), paddingRight: Math.max(16, insets.right) };
  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <ScrollView
        ref={ref}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        {...props}
        contentContainerStyle={[
          sides,
          { paddingTop: insets.top + 16, paddingBottom: bottom ? 24 : insets.bottom + 32 },
        ]}
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {bottom ? (
        <View style={[sides, { paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12), borderTopWidth: 2, borderColor: c.line, backgroundColor: c.card }]}>
          <View style={[styles.column, { gap: 0 }]}>{bottom}</View>
        </View>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[styles.card, { borderColor: c.line, backgroundColor: c.card }, style]}>{children}</View>;
}

export function Button({
  label,
  onPress,
  kind = "secondary",
  disabled = false,
  busy = false,
  icon: Icon,
  style,
  hint,
}: {
  label: string;
  onPress: () => void;
  /** En fylld knapp per vy (AGENTS.md avsnitt 7). */
  kind?: "primary" | "secondary" | "plain";
  disabled?: boolean;
  busy?: boolean;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  hint?: string;
}) {
  const { c } = useTheme();
  const off = disabled || busy;
  const color = kind === "primary" ? c.primaryForeground : kind === "plain" ? c.brand : c.ink;
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-disabled={off}
      aria-busy={busy}
      accessibilityHint={hint}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === "primary" && { backgroundColor: pressed ? c.brandDeep : c.brand },
        kind === "secondary" && { borderWidth: 2, borderColor: c.lineStrong, backgroundColor: pressed ? c.mist : c.card },
        kind === "plain" && { paddingHorizontal: 8, opacity: pressed ? 0.6 : 1 },
        off && { opacity: 0.5 },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={color} /> : Icon ? <Icon size={18} color={color} /> : null}
      <Text style={[VARIANTS.bold, { color, textAlign: "center", flexShrink: 1 }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, accessibilityLabel }: { label: string; selected: boolean; onPress: () => void; accessibilityLabel?: string }) {
  const { c } = useTheme();
  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      aria-label={accessibilityLabel ?? label}
      onPress={onPress}
      style={[styles.chip, { borderColor: selected ? c.brand : c.lineStrong, backgroundColor: selected ? c.accentSoft : c.card }]}
    >
      <Text style={[VARIANTS.smallBold, { color: selected ? c.brand : c.inkSoft }]}>{label}</Text>
    </Pressable>
  );
}

export function Chips({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View role="radiogroup" aria-label={label} style={styles.chips}>
      {children}
    </View>
  );
}

export function Progress({ value, total }: { value: number; total: number }) {
  const { c } = useTheme();
  return (
    <View aria-hidden style={{ height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: c.mist }}>
      <View style={{ height: 8, borderRadius: 4, width: `${total > 0 ? (value / total) * 100 : 0}%`, backgroundColor: c.gold }} />
    </View>
  );
}

export function Loading({ label = "Laddar…" }: { label?: string }) {
  const { c } = useTheme();
  return (
    <View role="status" style={{ flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center", padding: 32 }}>
      <ActivityIndicator color={c.brand} />
      <Txt variant="small" tone="inkMuted">
        {label}
      </Txt>
    </View>
  );
}

export function Notice({ children, tone = "energy" }: { children: ReactNode; tone?: "energy" | "plain" | "error" }) {
  const { c } = useTheme();
  const bg = tone === "energy" ? c.energySoft : tone === "error" ? c.coralSoft : c.mist;
  return (
    <View role="status" style={{ borderRadius: 14, padding: 14, gap: 8, backgroundColor: bg }}>
      {children}
    </View>
  );
}

export const styles = StyleSheet.create({
  column: { width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center", gap: 16 },
  card: { borderWidth: 2, borderRadius: 22, padding: 18, gap: 12 },
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  chip: { minHeight: 44, minWidth: 48, paddingHorizontal: 14, borderWidth: 2, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" },
});
