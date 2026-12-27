import { useState } from "react";
import { View } from "react-native";
import { friendlyAuthError, isUnconfirmed } from "@/lib/auth-errors";
import { useAuth } from "@/lib/supabase/auth-context";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { TextField } from "./text-field";
import { Button, Card, styles, Txt } from "./ui";

type Mode = "signin" | "signup" | "reset";

const TITLE: Record<Mode, string> = { signin: "Logga in", signup: "Skapa konto", reset: "Glömt lösenord" };
const SUBMIT: Record<Mode, string> = { signin: "Logga in", signup: "Skapa konto", reset: "Skicka länk" };

/** Inloggning med e-post och lösenord. Länkarna i mejlen öppnar webbplatsen; sedan loggar man in här. */
export function AuthForm() {
  const auth = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  if (!isSupabaseConfigured()) {
    return (
      <Card>
        <Txt variant="heading">Inloggningen är avstängd</Txt>
        <Txt tone="inkSoft">Den här versionen av appen saknar adressen till servern. Övning och provpass fungerar ändå.</Txt>
      </Card>
    );
  }

  function change(next: Mode) {
    setMode(next);
    setError(null);
    setSent(null);
    setUnconfirmed(false);
    setPassword("");
  }

  /** Kör ett anrop och visar ett begripligt fel. Sant om det gick bra. */
  async function attempt(work: () => Promise<{ error: string | null }>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const { error: message } = await work();
      if (message) {
        setError(/network|fetch/i.test(message) ? "Ingen kontakt med servern. Kontrollera nätet och försök igen." : friendlyAuthError(message));
        setUnconfirmed(isUnconfirmed(message));
      }
      return message === null;
    } catch {
      setError("Något gick fel. Försök igen.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    const address = email.trim();
    if (!address.includes("@")) return setError("Ange en giltig e-postadress.");
    if (mode === "reset") {
      if (await attempt(() => auth.sendPasswordReset(address))) setSent(`Vi har skickat en länk till ${address}. Välj ett nytt lösenord på webbplatsen och logga sedan in här.`);
      return;
    }
    if (!password) return setError("Ange ditt lösenord.");
    if (mode === "signin") {
      // Lyckas det byggs appen om med kontots data (onAuthChanged).
      await attempt(() => auth.signInWithEmail(address, password));
      return;
    }
    if (password.length < 8) return setError("Lösenordet måste vara minst 8 tecken.");
    let confirm = false;
    const ok = await attempt(async () => {
      const result = await auth.signUpWithEmail(address, password);
      confirm = result.needsConfirmation;
      return result;
    });
    if (ok && confirm) setSent(`Vi har skickat en länk till ${address}. Öppna den för att bekräfta kontot och logga sedan in här.`);
  }

  async function resend() {
    if (await attempt(() => auth.resendConfirmation(email.trim()))) setSent(`Nytt mejl skickat till ${email.trim()}. Kolla även skräpposten.`);
  }

  if (sent) {
    return (
      <Card>
        <Txt variant="heading">Kolla din inkorg</Txt>
        <Txt role="status">{sent}</Txt>
        <Button label="Till inloggningen" onPress={() => change("signin")} />
      </Card>
    );
  }

  return (
    <Card style={{ gap: 16 }}>
      <Txt variant="heading">{TITLE[mode]}</Txt>
      {mode === "reset" ? <Txt tone="inkSoft">Skriv din e-post så skickar vi en länk för att byta lösenord.</Txt> : null}
      <TextField
        label="E-post"
        value={email}
        onChangeText={setEmail}
        placeholder="du@exempel.se"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        keyboardType="email-address"
        returnKeyType={mode === "reset" ? "send" : "next"}
      />
      {mode === "reset" ? null : (
        <TextField
          label={mode === "signup" ? "Lösenord (minst 8 tecken)" : "Lösenord"}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          textContentType={mode === "signup" ? "newPassword" : "password"}
          returnKeyType="go"
          onSubmitEditing={() => void submit()}
        />
      )}
      {error ? (
        <Txt variant="smallBold" tone="coralInk" role="alert">
          {error}
        </Txt>
      ) : null}
      {unconfirmed ? <Button label="Skicka nytt bekräftelsemejl" onPress={() => void resend()} disabled={busy} /> : null}
      <Button kind="primary" label={SUBMIT[mode]} busy={busy} onPress={() => void submit()} />
      <View style={styles.between}>
        {mode === "signin" ? (
          <>
            <Button kind="plain" label="Skapa konto" onPress={() => change("signup")} />
            <Button kind="plain" label="Glömt lösenord?" onPress={() => change("reset")} />
          </>
        ) : (
          <Button kind="plain" label="Till inloggningen" onPress={() => change("signin")} />
        )}
      </View>
    </Card>
  );
}
