import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { DARK, LIGHT, type Colors } from "./colors";

export type ThemeMode = "system" | "light" | "dark";

const KEY = "hp-lift-theme";

function read(): ThemeMode {
  const v = localStorage.getItem(KEY);
  return v === "light" || v === "dark" ? v : "system";
}

type Theme = { c: Colors; dark: boolean; mode: ThemeMode; setMode: (mode: ThemeMode) => void };

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(read);
  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    if (next === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
  }, []);
  const dark = mode === "system" ? system === "dark" : mode === "dark";
  const value = useMemo(() => ({ c: dark ? DARK : LIGHT, dark, mode, setMode }), [dark, mode, setMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("useTheme måste användas inuti <ThemeProvider>");
  return theme;
}

export const FONT = {
  display: "Fredoka_600SemiBold",
  body: "Nunito_500Medium",
  bold: "Nunito_700Bold",
} as const;
