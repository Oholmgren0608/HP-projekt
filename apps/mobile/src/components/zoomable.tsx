import { Maximize2, X } from "~/components/icons";
import { useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "~/theme/theme";
import { Button, Txt } from "./ui";

/** Figuren ritas så här mycket större än den visas, så att den är skarp även inzoomad. */
const DETAIL = 3;

/** En figur som öppnas i helskärm, där den går att nypa och dra i. */
export function Zoomable({ label, ratio, children }: { label: string; /** Höjd delat med bredd. */ ratio: number; children: ReactNode }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const width = Math.min(window.width - 24, (window.height - insets.top - insets.bottom - 90) / ratio);

  return (
    <View>
      {children}
      <Pressable
        role="button"
        aria-label={`Förstora: ${label}`}
        onPress={() => setOpen(true)}
        style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" }}
      >
        <Maximize2 size={16} color={c.brand} />
        <Txt variant="smallBold" tone="brand">
          Förstora
        </Txt>
      </Pressable>
      <Modal visible={open} animationType="fade" onRequestClose={() => setOpen(false)} supportedOrientations={["portrait", "landscape"]}>
        <View style={{ flex: 1, backgroundColor: c.card, paddingTop: insets.top, paddingBottom: insets.bottom }}>
          <View style={{ alignItems: "flex-end", paddingHorizontal: 12 }}>
            <Button label="Stäng" kind="plain" icon={X} onPress={() => setOpen(false)} />
          </View>
          <ScrollView
            key={window.width}
            maximumZoomScale={4}
            bouncesZoom
            centerContent
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ alignItems: "center" }}
          >
            <View style={{ width, height: width * ratio, overflow: "hidden" }}>
              <View style={{ width: width * DETAIL, height: width * ratio * DETAIL, transformOrigin: "top left", transform: [{ scale: 1 / DETAIL }] }}>
                {children}
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
