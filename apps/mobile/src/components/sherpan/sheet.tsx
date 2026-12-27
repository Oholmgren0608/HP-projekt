import type { ReactNode } from "react";
import { Modal, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "~/theme/theme";
import { X } from "../icons";
import { Button, Txt } from "../ui";

/** Ett blad som dras upp över skärmen. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaProvider>
        <Body title={title} onClose={onClose}>
          {children}
        </Body>
      </SafeAreaProvider>
    </Modal>
  );
}

function Body({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { c } = useTheme();
  const { bottom, top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.paper, paddingBottom: bottom, paddingTop: top }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 10 }}>
        <Txt variant="heading">{title}</Txt>
        <Button kind="plain" label="Stäng" icon={X} onPress={onClose} />
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
