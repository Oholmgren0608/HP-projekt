import { View } from "react-native";
import { Button, Card, Screen, Txt } from "../ui";

const SENT = [
  "det du skriver och dina svar i chatten",
  "inmatade provresultat och hur det går i dina övningar",
  "din studieplan",
  "kunskapskartan, alltså vad Sherpan har noterat att du kan",
];

/** Visas före första meddelandet. Inget skickas innan eleven har godkänt. */
export function Consent({ onAccept }: { onAccept: () => void }) {
  return (
    <Screen>
      <View style={{ gap: 6 }}>
        <Txt variant="title">Sherpan</Txt>
        <Txt tone="inkSoft">Din AI-lärare. Den tar reda på vad du redan kan och går sedan ett steg i taget.</Txt>
      </View>
      <Card>
        <Txt variant="heading">Innan du börjar</Txt>
        <Txt>Sherpan är en AI, inte en människa, och kan ha fel. För att kunna svara skickas det här till företaget Anthropic, som gör AI-modellen:</Txt>
        <View style={{ gap: 6 }}>
          {SENT.map((text) => (
            <View key={text} style={{ flexDirection: "row", gap: 8 }}>
              <Txt aria-hidden>•</Txt>
              <Txt style={{ flex: 1 }}>{text}</Txt>
            </View>
          ))}
        </View>
        <Txt>Skriv inte namn, adress eller annat känsligt i chatten. Du kan ta tillbaka ditt godkännande under Profil.</Txt>
        <Button kind="primary" label="Godkänn och fortsätt" onPress={onAccept} />
      </Card>
    </Screen>
  );
}
