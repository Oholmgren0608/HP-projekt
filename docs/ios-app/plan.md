# HP Topp som iOS-app – plan för första versionen

Status: **godkänd av Marcus 2026-12-27. Steg 0–5 är byggda på grenen `ios-app-prototyp`. Steg 6 återstår: inget är
provat på en iPhone.** Oscar ska säga ja till React Native i stället för Capacitor innan grenen slås ihop med `main`.

Byggt och provat i webbläsarens förhandsvisning: övning med figurer, repetition, provpass som överlever omstart,
inloggning, kontobyte, synk och Sherpan. Inloggning, synk och Sherpan provades mot en lokal låtsasserver, eftersom
utvecklingsdatorn saknar databasens riktiga adress. Alla steg ligger i en gren i stället för en PR per steg, på Marcus
begäran. Så startar du appen: [`apps/mobile/README.md`](../../apps/mobile/README.md).

Första versionen är en **prototyp för en riktig iPhone**, inte en App Store-version. Den ska visa om React Native
håller för det svåraste i HP Topp innan resten av skärmarna byggs.

## Förslag

Appen byggs med **React Native och Expo** i samma repo. Webbplatsen finns kvar som i dag. Båda använder samma
Supabase, samma API och samma kod för frågeval, rättning, repetition, studieplan och synk. Appens skärmar skrivs nya.

- **Inte Capacitor** (som `PRODUCT.md` säger i dag): billigast och bara en uppsättning skärmar, men känns mindre som
  en iPhone-app. Marcus har sagt att tid och kostnad inte ska styra valet.
- **Inte Swift:** kan ge den allra bästa känslan, men studielogiken skulle finnas i två språk som kan börja räkna
  olika, och utvecklingen kräver i praktiken en Mac.
- **Priset för React Native:** varje ny funktion behöver två skärmar, en på webben och en i appen, för alltid.

## Beslut som behövs först

| # | Beslut | Förslag |
|---|---|---|
| 1 | React Native i stället för Capacitor | Ja. Marcus och Oscar behöver vara överens, eftersom det ändrar `PRODUCT.md` och `AGENTS.md` |
| 2 | Vilken iPhone testas appen på, och av vem? | En riktig iPhone med iOS 16.4 eller senare |
| 3 | Apple Developer-konto (betalt, årsavgift) | Behövs senast i steg 3. Välj person eller företag: på ett personligt konto visas personens namn som säljare |
| 4 | UHR:s frågor i prototypen | Nej, inte förrän UHR svarat skriftligt om appar (se nedan) |
| 5 | Utseende | Fjäll från början, eftersom webben är på väg dit |

## Vad som ingår

1. Övning i alla åtta delprov, med rättning och förklaringar
2. Ett helt provpass: 40 frågor på 55 minuter, eller 80 med förlängd provtid
3. Inloggning med e-post och lösenord, och synk med kontot
4. Sherpan: chatt, frågor och ritade bilder
5. Ljust och mörkt läge, stor text och VoiceOver på de skärmar som byggs

**Ingår inte:** duell, Alla mot alla, forum, profilbilder, Studiehjälp, personalsidor, Google-inloggning, notiser,
betalning och Android. Betalningar är dessutom utanför ramen enligt `AGENTS.md` avsnitt 2.

## UHR-frågor i prototypen

Tillståndet i `docs/juridik/uhr-tillstand-kvant.md` nämner "vår webapp". Om det gäller en app är en öppen punkt.
Prototypen använder därför bara våra egna frågor. De räcker:

| | ORD | LÄS | MEK | ELF | XYZ | KVA | NOG | DTK | Summa |
|---|---|---|---|---|---|---|---|---|---|
| Egna frågor i offlinekopian | 163 | 200 | 160 | 200 | 200 | 207 | 199 | 200 | 1 529 |

- UHR-frågorna tas bort både ur appens inbyggda bank och ur det som hämtas från databasen. Annars kommer de in vid
  första uppdateringen.
- Spärren mot **verbala** UHR-frågor (regel 1) gäller oförändrad och får ett eget test för appen.
- **Fälla:** `rememberShownQuestions` i `src/lib/practice.ts` tar bort id:n som inte finns i banken, och listan synkas.
  Utan UHR-frågor skulle appen radera kontots minne av vilka UHR-frågor som redan visats. Appen måste behålla
  okända UHR-id:n, med ett test. Felkort för UHR-frågor göms i appen men ligger kvar.

## Så byggs den

### Mappar

Appen läggs i `apps/mobile/` med **egen `package.json` och egen låsfil**. Webben ligger kvar i roten.

- Då påverkar Expo varken webbens `npm ci`, `npm audit` i CI eller bygget för Cloudflare.
- Metro (appens byggverktyg) får läsa `src/lib` via samma `@/`-alias som webben. React och Supabase ska alltid
  hämtas från appens egna paket: två React-versioner i samma app ger fel när den körs.
- Expos vanliga väg är npm workspaces. Vi byter till det om den delade mappen krånglar i steg 1.
- Rotens `tsconfig.json` och ESLint tar i dag med alla mappar och måste undanta `apps/mobile/`. Appen får egna
  kontroller och ett eget CI-jobb.

Expos dokumentation visar SDK 58 (React Native 0.88, React 19.3.0, iOS 16.4+), men ett exempel där nämner SDK 59.
Kontrollera vilken version som är den stabila när steg 1 börjar, och lås den.

### Vad som delas

| Del | Vad som händer |
|---|---|
| `quiz.ts`, `random.ts`, `subtests.ts`, `uhr.ts`, `practice.ts`, `practice-modes.ts` | Delas (`practice.ts` med ändringen ovan) |
| `error-srs.ts`, `question-mastery.ts`, `progress-history.ts`, `hp-scores.ts` | Delas. Poänglogiken ändras inte |
| `larare/drawings.ts`, `expression.ts`, `conversation.ts`, `plan.ts`, `content/dtk-figures.ts` | Delas |
| `use-quiz.ts`, `use-quiz-countdown.ts` | Delas, men provet ska kunna återupptas |
| `sync/merge.ts`, `sync/storage-sync.ts` | Delas via ett litet plattformslager |
| `content/questions-provider.ts`, `bank-cache.ts` | Delas. IndexedDB byts mot SQLite i appen |
| `supabase/auth-context.tsx`, `larare/api.ts` | Anpassas: appstart, full adress till servern, strömmat svar |
| Skärmar, meny, CSS, SVG-komponenter | Skrivs nya. Färger, typsnitt och mått hämtas från Fjäll |

**Plattformslager:** en liten fil med det som skiljer webb och app: lagring, "nätet är tillbaka", "appen är framme
igen", händelser och "ladda om". Webbens variant gör exakt samma sak som i dag. Expo SQLite har ett synkront
`localStorage`, så synklogiken bör inte behöva skrivas om. Det bekräftas i steg 1.

**Omladdning:** synken kör `window.location.reload()` på tre ställen. I appen byggs skärmarna om från sparad data i
stället, och aldrig mitt i ett prov.

### Server och databas

Inga migrationer, RLS-ändringar eller nya API-vägar behövs. CORS behövs inte heller, eftersom det är en regel för
webbläsare. Appen får bara Supabases publika nyckel, aldrig service-role-nyckeln (regel 4).

### Inloggning

E-post och lösenord. Länkar för att bekräfta konto och byta lösenord öppnar webbplatsen; sedan loggar man in i appen.
Därför behövs varken en slutlig domän eller applänkar nu. Konton som bara har Google kan inte logga in i prototypen.

Övning och provpass fungerar utan konto (regel 5). Sherpan kräver konto, och servern räknar det dagliga taket som i dag.

## Steg

Varje steg är en egen PR. Nästa steg börjar när det förra är klart.

### Steg 0 – Rätta synken på webben

Tre problem finns redan på webben och skulle följa med till appen (`src/lib/sync/storage-sync.ts`):

1. Har sessionen gått ut när appen startar visas förra användarens data i gästläget.
2. Vid utloggning rensas lokal data även om säkerhetskopian inte gick att spara. Osynkad övning kan då försvinna.
3. Synken efter inloggning eller start kan ladda om sidan mitt i ett prov, och svaren finns bara i minnet.

**Klart när:** varje fel har ett test som misslyckas utan rättningen, och T1–T11 fortfarande går igenom.

För problem 1 måste vi bestämma vad som visas när en session gått ut. Förslag: lägg undan datan och visa "Logga in igen
för att se din övning". Den kommer tillbaka när samma konto loggar in.

### Steg 1 – Tom app som delar kod

Expo-projekt, delad mapp, plattformslager och en testskärm som bygger ett provpass med den delade koden.

**Klart när:**
- appen startar på iPhonen och samma frö ger samma frågor som på webben
- `localStorage` från SQLite klarar det synken behöver, även efter omstart
- webbens alla kontroller och båda byggena går igenom

Pröva först i gratisappen Expo Go. Stöder den inte den valda SDK-versionen behövs Apple-kontot redan här.

### Steg 2 – Övning utan nät

Startsida, val av delprov, frågor, rättning och förklaringar. Banken läses från telefonen direkt och uppdateras i
bakgrunden. I dag väntar koden upp till 8 sekunder på databasen först. En uppdatering byter aldrig frågor i ett pass
som pågår. DTK:s diagram, tabeller och kartor ritas i appen och går att zooma.

**Klart när:** kriterium 1, 2 och 3 nedan håller.

### Steg 3 – Provpass som överlever

Efter varje svar sparas fråge-id:n och ordning, svar, valt alternativ, plats, starttid och sluttid. Klockan går mot
sluttiden även när appen är stängd. Har tiden gått ut lämnas provet in med de sparade svaren. Varje prov får ett id
så att resultatet inte räknas två gånger om appen stängs precis när det sparas.

**Klart när:** kriterium 4 håller. Från det här steget behövs Apple-kontot: Expo Go räcker inte för att pröva appen
som den ska levereras, och från Windows byggs den i Expos molntjänst (EAS).

### Steg 4 – Konto och synk

Inloggning, utloggning, kontobyte och synk när nätet eller appen kommer tillbaka.

**Bara testkonton** tills kriterium 5 och 6 håller. Appen skriver till samma databas som webben, så ett synkfel kan
skada riktig övningshistorik.

### Steg 5 – Sherpan

Chatt med strömmat svar, frågor, kunskapskarta, studieplan och alla `rita_*`-bilder. Samma regler som på webben: modellen
skickar bara värden, `drawings.ts` kontrollerar dem, och appen visar aldrig SVG, HTML eller kod från modellen. Det
står på sidan att Sherpan är en AI-lärare.

Före första meddelandet förklarar appen att chatten **och** resultat, övningsstatistik, studieplan och kunskapskarta
skickas till Anthropic, och ber om ett ja.

**Klart när:** kriterium 7 håller.

### Steg 6 – Prov på riktig iPhone och beslut

Gå igenom alla kriterier, skriv resultatet i den här filen och bestäm hur det går vidare.

## Godkänt eller inte

Allt provas på en riktig iPhone. "Auto" betyder att det också ska finnas ett automatiskt test.

| # | Kriterium | Auto |
|---|---|---|
| 1 | Nyinstallerad app i flygplansläge visar första frågan inom 3 sekunder | |
| 2 | En tät DTK-figur är skarp, zoomar mjukt och har en tabell som VoiceOver kan läsa | |
| 3 | En lång LÄS-text är bekväm att rulla och läsa, även med stor text, och man hittar tillbaka till frågan | |
| 4 | Appen tvångsstängs mitt i ett prov: samma frågor, svar, plats och återstående tid. Resultatet räknas en gång | Ja |
| 5 | Övning utan nät, som gäst och på två enheter, slås ihop utan att något försvinner eller räknas dubbelt | Ja |
| 6 | Byte av konto och utgången session visar aldrig en annan persons data | Ja |
| 7 | Sherpans svar strömmar mjukt, tangentbordet täcker inget och texten i bilderna hamnar rätt | |
| 8 | En ny version ovanpå den gamla behåller övningen och saknar inga figurer | Ja |
| 9 | Liten iPhone, mörkt läge och "minska rörelse" fungerar på alla skärmar | |
| 10 | Webbplatsen fungerar precis som förut | Ja |

**Beslut efter steg 6:**
- **Allt håller:** bygg resten i React Native.
- **4, 5, 6, 8 eller 10 faller:** rätta innan något mer byggs. Det är fel i logiken och beror inte på React Native.
- **1, 2, 3, 7 eller 9 faller trots riktiga försök:** bygg just den delen i Swift inuti appen. Räcker inte det
  omprövar vi hela valet.

## Före App Store (inte nu)

- UHR:s skriftliga svar om appar, offlinekopior, figurer och framtida betald användning. **Fråga redan nu.**
- Radera konto i appen. `deleteAccount` är en server action och måste även bli en API-väg.
- Profilbilden ligger kvar i `avatars` när ett konto raderas, trots att integritetspolicyn säger något annat. Det är
  ett fel på webben i dag och bör rättas separat.
- Google-inloggning kräver troligen även Logga in med Apple. Utan Google behöver Google-konton en annan väg in.
- Forum och spel kräver rapportering, blockering, ordfilter och regler, eftersom användarnamn och bilder syns.
- Integritetsuppgifter, åldersgräns, säljaruppgifter för EU och ett testkonto åt Apples granskare.
- Får appen visa UHR-figurer följer omkring 33 MB bilder med. Nya frågor får inte peka på bilder som en äldre
  installerad app saknar.
- Inloggningen sparas i appens vanliga lagring. Flytta den till iPhonens nyckelring (`expo-secure-store`).
- Slutlig domän och applänkar för inbjudningar och e-postlänkar.

Apples regler ändras. Kontrollera dem på nytt när App Store-versionen planeras.

## Filer som ändras när planen är godkänd

- `AGENTS.md`: stack, kommandon, projektkarta och regeln att nya funktioner behöver en plan för båda skärmarna
- `PRODUCT.md`: raderna om Capacitor
- `docs/KNOWN_ISSUES.md`: de tre synkproblemen, tills de är rättade
