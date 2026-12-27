import { useEffect, useRef, type RefObject } from "react";
import type { ScrollViewInstance } from "react-native";

/** Rullar till toppen när `key` byts, t.ex. vid nästa fråga. */
export function useScrollToTop(scroll: RefObject<ScrollViewInstance | null>, key: string): void {
  const previous = useRef(key);
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [scroll, key]);
}
