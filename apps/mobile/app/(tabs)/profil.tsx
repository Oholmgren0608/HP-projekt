import Constants from "expo-constants";
import { useState } from "react";
import { Linking, View } from "react-native";
import { siteOrigin } from "@/lib/platform";
import { useAuth } from "@/lib/supabase/auth-context";
import { AuthForm } from "~/components/auth-form";
import { RestartCard } from "~/components/restart-results";
import { SessionExpiredNotice } from "~/components/session-expired-notice";
import { Button, Card, Chip, Chips, Loading, Screen, Txt } from "~/components/ui";
import { confirmAction } from "~/lib/confirm";
import { hasConsent, withdrawConsent } from "~/lib/sherpan-consent";
import { useRevision } from "~/lib/use-revision";
import { useTheme, type ThemeMode } from "~/theme/theme";

const THEMES: { value: ThemeMode; label: string }[] = [
  { value: "system", label: "Som telefonen" },
  { value: "light", label: "Ljust" },
  { value: "dark", label: "Mörkt" },
];

export default function Profile() {
  const { user, loading, username, signOut } = useAuth();
  const { mode, setMode } = useTheme();
  const [busy, setBusy] = useState(false);
  // Samtycket kan ha getts på Sherpans skärm sedan sist.
  useRevision();
  const [, setWithdrawn] = useState(0);

  async function leave() {
    setBusy(true);
    try {
      await signOut();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen automaticallyAdjustKeyboardInsets>
      <Txt variant="title">Profil</Txt>
      <SessionExpiredNotice />
      {loading ? (
        <Loading />
      ) : user ? (
        <Card>
          <Txt variant="heading">{username ?? "Inloggad"}</Txt>
          <Txt tone="inkSoft">{user.email}</Txt>
          <Txt variant="small" tone="inkMuted">
            Din övning synkas med kontot när du har nät.
          </Txt>
          <Button
            label="Logga ut"
            busy={busy}
            onPress={() => confirmAction("Logga ut?", "Din övning finns kvar i kontot. Lektionerna hos Sherpan tas bort från telefonen.", "Logga ut", () => void leave())}
          />
        </Card>
      ) : (
        <>
          <Txt tone="inkSoft">Du kan öva utan konto. Logga in för att få med övningen till andra enheter och för att använda Sherpan.</Txt>
          <AuthForm />
        </>
      )}
      <RestartCard />
      <Card>
        <Txt variant="heading">Utseende</Txt>
        <Chips label="Utseende">
          {THEMES.map((t) => (
            <Chip key={t.value} label={t.label} selected={mode === t.value} onPress={() => setMode(t.value)} />
          ))}
        </Chips>
      </Card>
      {user && hasConsent(user.id) ? (
        <Card>
          <Txt variant="heading">Sherpan och dina uppgifter</Txt>
          <Txt tone="inkSoft">Du har godkänt att det du skriver till Sherpan och ditt studieunderlag skickas till Anthropic.</Txt>
          <Button
            label="Ta tillbaka godkännandet"
            onPress={() => {
              withdrawConsent(user.id);
              setWithdrawn((n) => n + 1);
            }}
          />
        </Card>
      ) : null}
      <View style={{ alignItems: "flex-start" }}>
        <Button kind="plain" label="Integritetspolicy" onPress={() => void Linking.openURL(`${siteOrigin()}/integritetspolicy`)} />
        <Txt variant="small" tone="inkMuted" style={{ paddingHorizontal: 8 }}>
          HP Topp {Constants.expoConfig?.version ?? ""}, testversion
        </Txt>
      </View>
    </Screen>
  );
}
