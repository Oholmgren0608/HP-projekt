import { useState } from "react";
import { View } from "react-native";
import { useAuth } from "@/lib/supabase/auth-context";
import { SESSION_EXPIRED_KEY } from "@/lib/sync/storage-sync";
import { Button, Notice, styles, Txt } from "./ui";

/** Visas när sessionen har gått ut och kontots övning har lagts undan. */
export function SessionExpiredNotice({ onSignIn }: { onSignIn?: () => void }) {
  const { user, loading } = useAuth();
  const [expired, setExpired] = useState(() => localStorage.getItem(SESSION_EXPIRED_KEY) !== null);
  if (loading || user || !expired) return null;
  function dismiss() {
    localStorage.removeItem(SESSION_EXPIRED_KEY);
    setExpired(false);
  }
  return (
    <Notice>
      <Txt variant="bold">Du har loggats ut. Logga in igen för att se din övning.</Txt>
      <View style={styles.row}>
        {onSignIn ? <Button label="Logga in" onPress={onSignIn} /> : null}
        <Button kind="plain" label="Stäng" onPress={dismiss} />
      </View>
    </Notice>
  );
}
