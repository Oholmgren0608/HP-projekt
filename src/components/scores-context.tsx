"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  clearScores as clearStoredScores,
  loadScores,
  markScoresSaved,
  saveScores,
  type ScoreInput,
} from "@/lib/hp-scores";
import { buildScoreProfile, type ScoreProfile } from "@/lib/score-profile";
import { useHydrated } from "@/lib/use-hydrated";
import { appendScoreSnapshot, ensureScoreBaseline } from "@/lib/progress-history";
import { SCORES_STORAGE_KEY } from "@/lib/hp-scores";

type ScoresContextValue = {
  /** Sparat underlag. `null` = inget sparat — visa tomt läge, aldrig gissade siffror. */
  scores: ScoreInput | null;
  /** Prioriteringar per delprov. `null` följer av `scores === null`. */
  profile: ScoreProfile | null;
  ready: boolean;
  updateScores: (next: ScoreInput) => void;
  clearScores: () => void;
};

const ScoresContext = createContext<ScoresContextValue | null>(null);

export function ScoresProvider({ children }: { children: ReactNode }) {
  const [scores, setScores] = useState<ScoreInput | null>(loadScores);
  const ready = useHydrated();

  // Baslinjen i historiken skrivs bara när det finns ett sparat underlag —
  // annars skulle grafen få en mätpunkt som aldrig mättes.
  useEffect(() => {
    const saved = loadScores();
    if (saved) ensureScoreBaseline(saved);
  }, []);

  useEffect(() => {
    // Läs om underlaget så att skrivningar från andra flikar slår igenom.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== SCORES_STORAGE_KEY) return;
      setScores((current) => {
        const next = loadScores();
        return JSON.stringify(next) === JSON.stringify(current) ? current : next;
      });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const updateScores = useCallback((next: ScoreInput) => {
    saveScores(next);
    markScoresSaved();
    setScores(next);
    appendScoreSnapshot(next);
  }, []);

  const clearScores = useCallback(() => {
    clearStoredScores();
    setScores(null);
  }, []);

  const profile = useMemo(() => (scores ? buildScoreProfile(scores) : null), [scores]);

  const value = useMemo(
    () => ({
      scores,
      profile,
      ready,
      updateScores,
      clearScores,
    }),
    [scores, profile, ready, updateScores, clearScores],
  );

  return <ScoresContext.Provider value={value}>{children}</ScoresContext.Provider>;
}

export function useScores() {
  const ctx = useContext(ScoresContext);
  if (!ctx) throw new Error("useScores must be used within ScoresProvider");
  return ctx;
}
