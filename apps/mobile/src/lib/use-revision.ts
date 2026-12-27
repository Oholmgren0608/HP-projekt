import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

/** Ett tal som ökar varje gång skärmen visas, så att den läser om lagringen. */
export function useRevision(): number {
  const [revision, setRevision] = useState(0);
  useFocusEffect(useCallback(() => setRevision((n) => n + 1), []));
  return revision;
}
