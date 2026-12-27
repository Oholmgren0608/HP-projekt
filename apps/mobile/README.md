# HP Topp för iPhone (prototyp)

React Native med Expo SDK 58. Studielogiken delas med webbplatsen (`src/lib` i roten). Skärmarna är appens egna.
Plan och kriterier: [`docs/ios-app/plan.md`](../../docs/ios-app/plan.md).

## Prova på din iPhone

Du behöver en iPhone med iOS 16.4 eller senare och gratisappen **Expo Go** från App Store. Inget Apple-konto för utvecklare behövs.

1. Installera paketen första gången: `npm ci` i `apps/mobile`.
2. Kopiera `.env.example` till `.env` och fyll i Supabase-adressen och den **publika** nyckeln (samma som
   `NEXT_PUBLIC_SUPABASE_URL` och `NEXT_PUBLIC_SUPABASE_ANON_KEY` på webben). Utan dem fungerar övning och provpass, men inte
   inloggning och Sherpan. Lägg aldrig service-role-nyckeln här.
3. Kör `npm start` i `apps/mobile`. Datorn och telefonen ska vara på samma wifi.
4. Rikta telefonens kamera mot QR-koden och öppna den i Expo Go.

Får telefonen ingen kontakt: kör `npx expo start --tunnel`, eller tillåt Node i Windows-brandväggen.

**Logga bara in med ett testkonto** tills synken är provad på telefon. Appen skriver till samma databas som webbplatsen.

## Kommandon

| Kommando | Vad det gör |
|---|---|
| `npm start` | Startar appen för telefonen |
| `npm run web` | Förhandsvisning i webbläsaren, port 43125. Sherpan fungerar inte där, eftersom webbplatsen inte tar emot anrop från andra adresser |
| `npm run typecheck`, `npm run lint`, `npm test` | Kontroller |
| `npm run bundle:ios` | Paketerar koden som i en riktig version |

`npm run bank` körs automatiskt och skriver appens frågebank till `generated/`: bara egna frågor, aldrig UHR:s. Det skriver också de uppdelade
förklaringarna från `content/forklaringar/` (`scripts/forklaringar/README.md`). En fråga utan uppdelning visar hela texten.

## Så hänger det ihop

- `@/` är den delade koden i rotens `src/`, `~/` är appens egen `src/`. Aliasen finns i `metro.config.js`, `tsconfig.json` och
  `vitest.config.mts`.
- Fyra delade moduler har en egen variant i `src/shims/`: `platform`, `supabase/config`, `content/bank-source` och
  `content/bank-cache`.
- `index.ts` startar i ordning: lagringen (SQLite), `src/boot.ts` som gör klart ett resultat som avbröts när appen stängdes, och
  sedan skärmarna.
- Ikoner hämtas från `src/components/icons.ts`, en i taget, så att inte hela ikonpaketet följer med.
