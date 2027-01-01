# A6: Personuppgiftsbiträdesavtal med Supabase och Cloudflare

DPIA-åtgärd A6 (`dpia-studiehjalp-experter.md`). Villkoren är kontrollerade 2026-11-01 mot:
- supabase.com/legal/dpa (version 1, 1 augusti 2026),
- cloudflare.com/cloudflare-customer-dpa (version 6.4, 3 april 2026; kontrollerad 2027-01-01).

Menyernas namn i Supabase och Cloudflare kan ändras. Leta efter motsvarande ställe om något heter annorlunda.

## Varför

Enligt artikel 28 i GDPR måste det finnas ett skriftligt avtal med varje leverantör som behandlar personuppgifter för din räkning (ett personuppgiftsbiträde). Du ska också kunna visa avtalet om IMY frågar.

## 1. Supabase: databas, inloggning och fillagring

**Läget:** Supabases DPA *"supplements and forms part of the Supabase Terms of Service"*. Den gäller alltså automatiskt för alla planer, även gratisplanen, så det finns inget att signera.
- Avtalspart är **Supabase Pte. Ltd.** (Singapore).
- EU:s standardavtalsklausuler (SCC 2021/914) ingår i avtalet (klausul 12).
- Supabase lovar att lagra data i den region du har valt (klausul 6.1). Projektets databas ligger i `eu-west-1`, alltså Irland.

**Gör så här:**
1. Logga in på supabase.com/dashboard med kontot som äger HP Topp-projektet.
2. Öppna organisationen och gå till organisationens inställningar (*Organization settings*).
3. Öppna *Legal documents*.
   - Ladda ned **DPA** som PDF.
   - Ladda ned **Transfer Impact Assessment (TIA)** om den finns.
   - SOC 2-rapporten finns bara på Team- och Enterprise-planerna och behövs inte.
4. Om det inte går att ladda ned en PDF: öppna supabase.com/legal/dpa och spara sidan som PDF med webbläsarens utskriftsfunktion. Filnamnet ska ha med datum, till exempel `supabase-dpa-v1-2026-08-01.pdf`.
5. Spara också underbiträdeslistan, supabase.com/legal/customer-resources/subprocessor-list, som PDF.
6. Kontrollera att projektets region är *West EU (Ireland)*: *Project settings → General*, eller titta på databasens adress.
7. Valfritt: prenumerera på ändringar i underbiträdeslistan om Supabase erbjuder det. Enligt DPA:n meddelas ändringar i förväg, och du har rätt att invända.

## 2. Cloudflare: webbhotell och serverfunktioner (sedan 2026-12-19)

Appen körs på Cloudflare Workers sedan 2026-12-19 och inte längre på Vercel (Oscar). Vercel-avsnittet som stod här
tidigare gäller inte längre.

**Vad Cloudflare behandlar:**
- **Workers:** alla anrop till appen går genom Workern `hp-lift`: IP-adress, webbläsarinformation, inloggningstoken
  och det som skickas till servern, till exempel meddelanden till Sherpan och expertansökningar. Servern laddar också
  ned varje expertunderlag för att kontrollera storlek och filtyp (`src/app/studiehjalp/actions.ts`).
- **Cloudflare Images:** profilbilder kodas om (`src/lib/avatar/reencode.workers.ts`). Originalbilden, som kan innehålla
  metadata som plats, skickas dit och kommer tillbaka förminskad. Appen tar bort metadatan som finns kvar och sparar
  bilden hos Supabase.
- **Cron Trigger:** kör gallringen av Studiehjälps underlag dagligen 03.30 UTC.
- Appen har ingen databas eller egen lagring hos Cloudflare. Allt sparas hos Supabase.

**Läget** (kontrollerat 2027-01-01 mot cloudflare.com/cloudflare-customer-dpa, version 6.4 från 3 april 2026, och
cloudflare.com/terms):
- Självbetjäningsavtalet (*Self-Serve Subscription Agreement*) tar in DPA:n genom hänvisning, utan krav på betald plan.
  Avtalet omfattar också gratistjänster (avsnitt 2.6). Det finns inget separat att signera.
- **Nytt avtal 15 januari 2027:** Cloudflare har publicerat en ny version av självbetjäningsavtalet som gäller från den
  dagen (cloudflare.com/terms-update). Den tar fortfarande in DPA:n och omfattar gratistjänster, men avsnitt 2.5.5 om
  trafikdata är utökat med *Threat Intelligence Data*. Läs den och spara den som PDF.
- Cloudflare får inte använda personuppgifterna för marknadsföring eller reklam (DPA 3.1). Data som härleds från trafiken
  (*Network Data*) får användas för att driva och utveckla tjänsterna (självbetjäningsavtalet 2.5.5).
- Överföring till USA sker via EU–US Data Privacy Framework. EU:s standardavtalsklausuler (2021/914) ingår i DPA:n.
  Certifieringen var aktiv på dataprivacyframework.gov 2026-11-21.
- Workers körs normalt i ett datacenter nära besökaren, som kan ligga utanför EU. Databasen ligger kvar hos Supabase i
  Irland. Att hålla behandlingen inom EU kräver Cloudflares Enterprise-plan (kontrollerat 2026-11-21).
- Nya underbiträden läggs upp minst 30 dagar innan de används, och du kan invända skriftligt inom 10 dagar (DPA 4).

**Beslutat av Oscar 2026-11-21:**
- Kontot ska ha **Workers Paid**.
- **Workers Logs** ska vara avstängt, så att appens loggar inte sparas hos Cloudflare. Det är påslaget från början för nya
  Workers och stängs av i `cloudflare.config.ts` (`observability: { enabled: false }`).
- **Web Analytics, Zaraz och bot-skydd som sätter cookies** (till exempel Bot Fight Mode) ska vara avstängda. Ska något av
  dem slås på måste integritetspolicyn, avsnitt 8, uppdateras först.

**Öppna frågor:**
- Räcker Data Privacy Framework och standardavtalsklausulerna, eller behövs en egen överföringsbedömning (TIA) för länder
  utanför EES och USA?
- Ska integritetspolicyn säga något om *Network Data*?

**Gör så här:**
1. Logga in på dash.cloudflare.com med kontot som äger Workern `hp-lift` och kontrollera under *Billing* att det har
   Workers Paid.
2. Spara som PDF med datum: DPA:n (till exempel `cloudflare-dpa-v6.4-2026-04-03.pdf`), självbetjäningsavtalet och
   underbiträdeslistan (cloudflare.com/gdpr/subprocessors/cloudflare-services, uppdaterad 1 oktober 2025). Spara också
   Cloudflares post på dataprivacyframework.gov/list.
3. Lägg in hemligheterna under *Workers → hp-lift → Settings → Variables and Secrets*: `SUPABASE_SERVICE_ROLE_KEY`,
   `ANTHROPIC_API_KEY`, `REVIEW_ALLOWED_EMAILS` och `CRON_SECRET`. **Klart:** alla fyra fanns där 2027-01-01.
4. **Klart 2027-01-01:** Vercel-projektet är borttaget. Det låg kvar och svarade på sin gamla adress fram till dess.
   Vercel-adresserna är också borttagna i Supabase Auth, och Vercels GitHub-app är avinstallerad.

## 2b. Anthropic: kontroll av profilbilder (sedan 2026-11-07) och AI-läraren (sedan 2026-12-19)

**Läget:**
- Profilbilder skickas (förminskade, utan metadata och utan namn eller e-post) till Anthropics API för en
  automatisk kontroll med Claude Opus 5.5 innan de syns (`docs/profilbild/plan.md`).
- AI-läraren (`/larare`) skickar elevens meddelanden, svar och ett underlag (HP-resultat, andel rätt per delprov,
  kunskapskartan, studieplanen) till Claude Haiku 5.5. Namn och e-post skickas inte, men eleven kan själv skriva personuppgifter i
  chatten.

**Gör så här:**
1. Skapa en API-nyckel under ett organisationskonto på console.anthropic.com och lägg den som `ANTHROPIC_API_KEY`
   som hemlighet i Cloudflare-Workern `hp-lift`. Utan nyckeln hamnar alla nya bilder hos teamet.
2. Kontrollera att Anthropics kommersiella villkor och personuppgiftsbiträdesavtal (DPA, med standardavtalsklausuler)
   gäller för kontot, och spara dem som PDF med datum.
3. Kontrollera att API-data inte används för träning (Anthropics standard för API-kunder) och vilken lagringstid
   som gäller.
4. Stäm av formuleringen om Anthropic i integritetspolicyn (avsnitt 7) mot det du har sparat.

## 3. Google-inloggning

Ingen åtgärd behövs. Vid "Fortsätt med Google" är Google en egen personuppgiftsansvarig för användarens Google-konto och inte ditt biträde. Det står redan i integritetspolicyn.

## 4. Spara och dokumentera

Lägg PDF:erna i en mapp som bara du kommer åt, till exempel i molnlagring. Lägg dem inte i Git-repot. Fyll sedan i loggen nedan.

| Leverantör | Plan | DPA-version | Sparad som | Region | Datum | Klart |
|---|---|---|---|---|---|---|
| Supabase | | v1, 1 aug 2026 | | eu-west-1 (Irland) | | ☐ |
| Cloudflare | Workers Paid (kontrollera) | v6.4, 3 apr 2026 | | Globalt (Workers) | | ☐ |

När båda raderna är klara:
- markera A6 som klar i DPIA:n,
- ta bort anteckningarna märkta **Kontrollera** i integritetspolicyn.

## 5. Varje år eller när något ändras

- Läs DPA:erna och underbiträdeslistorna igen och spara nya versioner om de har ändrats.
- När bolaget är bildat ska konton och avtal flyttas till bolaget. Då blir bolaget kunden i båda tjänsterna, och integritetspolicyn uppdateras.
- Ny leverantör, till exempel för annonser, betalning (Stripe) eller video: ett biträdesavtal behövs innan den börjar användas.
