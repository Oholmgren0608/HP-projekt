import { useCallback, useEffect, useRef, type RefObject } from "react";
import { AccessibilityInfo, useWindowDimensions, type ScrollViewInstance } from "react-native";

/** Rullar till toppen när `key` byts, t.ex. vid nästa fråga. */
export function useScrollToTop(scroll: RefObject<ScrollViewInstance | null>, key: string): void {
  const previous = useRef(key);
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [scroll, key]);
}

/** Så mycket av svarsalternativen som ligger kvar ovanför rättningen. */
const KEEP_ABOVE = 90;

/** Rullar så att rättningen börjar högt upp, med det sista alternativet kvar ovanför. `y` är läget i skärmens spalt. */
export function useReveal(scroll: RefObject<ScrollViewInstance | null>): (y: number) => void {
  const { height } = useWindowDimensions();
  return useCallback(
    (y) => {
      // Syns början redan i skärmens övre del behövs ingen rörelse.
      if (y < height * 0.3) return;
      void AccessibilityInfo.isReduceMotionEnabled().then((reduced) =>
        scroll.current?.scrollTo({ y: y + 16 - KEEP_ABOVE, animated: !reduced }),
      );
    },
    [scroll, height],
  );
}
