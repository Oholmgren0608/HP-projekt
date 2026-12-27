import { Alert, Platform } from "react-native";

/** Frågar innan något görs som inte går att ångra. */
export function confirmAction(title: string, text: string, action: string, onConfirm: () => void): void {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n${text}`)) onConfirm();
    return;
  }
  Alert.alert(title, text, [
    { text: "Avbryt", style: "cancel" },
    { text: action, style: "destructive", onPress: onConfirm },
  ]);
}
