import { Fredoka_600SemiBold } from "@expo-google-fonts/fredoka/600SemiBold";
import { Nunito_500Medium } from "@expo-google-fonts/nunito/500Medium";
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { AppState, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ScoresProvider } from "@/components/scores-context";
import { reloadGamification } from "@/lib/gamification/engine";
import { AuthProvider } from "@/lib/supabase/auth-context";
import { getSupabase } from "@/lib/supabase/client";
import { onReload } from "~/shims/platform";
import { ThemeProvider, useTheme } from "~/theme/theme";

void SplashScreen.preventAutoHideAsync();

/** Sessionen förnyas bara när appen är framme; iOS stoppar klockor i bakgrunden. */
function useSessionRefresh() {
  useEffect(() => {
    const auth = getSupabase()?.auth;
    if (!auth) return;
    if (AppState.currentState === "active") void auth.startAutoRefresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void auth.startAutoRefresh();
      else void auth.stopAutoRefresh();
    });
    return () => subscription.remove();
  }, []);
}

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts({ Fredoka_600SemiBold, Nunito_500Medium, Nunito_700Bold });
  const ready = fontsReady || fontError !== null;
  // Synken ber om en omladdning när kontots data har bytts ut: allt byggs då om från lagringen.
  const [version, setVersion] = useState(0);
  useEffect(
    () =>
      onReload(() => {
        reloadGamification();
        setVersion((v) => v + 1);
      }),
    [],
  );
  useSessionRefresh();
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider key={version}>
        <AuthProvider>
          <ScoresProvider>
            <Screens />
          </ScoresProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { c, dark } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="ova/[delprov]" options={{ gestureEnabled: false }} />
        <Stack.Screen name="provpass" options={{ gestureEnabled: false }} />
        <Stack.Screen name="repetition" />
      </Stack>
    </View>
  );
}
