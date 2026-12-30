"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Stopwatch } from "@/lib/practice-flow";

/** Övningens timer: räknar uppåt medan `running` är sant och står still däremellan. */
export function useAnswerTimer(running: boolean): { seconds: number; readMs: () => number } {
  const watch = useRef(new Stopwatch());
  const [seconds, setSeconds] = useState(0);
  const readMs = useCallback(() => watch.current.read(Date.now()), []);

  useEffect(() => {
    if (!running) return;
    const stopwatch = watch.current;
    stopwatch.start(Date.now());
    const id = setInterval(() => setSeconds(Math.floor(readMs() / 1000)), 250);
    return () => {
      clearInterval(id);
      stopwatch.pause(Date.now());
    };
  }, [running, readMs]);

  return { seconds, readMs };
}
