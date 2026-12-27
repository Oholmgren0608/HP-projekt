# Dela upp förklaringar

Appen och webbplatsen visar en förklaring i delar: lösning, uträkningar, slutsats och varför varje fel alternativ är fel. Uppdelningen är
markeringar i den befintliga texten. **Inga ord skrivs om.** Koden som läser markeringarna är `src/lib/explanation.ts`.

1. Två AI:er delar upp samma frågor var för sig enligt reglerna nedan och skriver `A.json` och `B.json`.
2. `npx tsx scripts/forklaringar/spara.ts A.json B.json` sparar dem som stämmer överens i `content/forklaringar/` och skriver ut resten.
3. En människa avgör resten i `avgjorda.json` (samma format), som skickas med som tredje fil.
4. `npm test` i `apps/mobile` kontrollerar alla sparade förklaringar mot frågebanken.

Ändras en fråga eller dess förklaring stämmer inte fingeravtrycket längre. Då visas hela texten tills den har delats upp igen.

## Regler för uppdelningen

Indata: en lista med frågor (id, delprov, alternativ med bokstav, rätt bokstav, `explain`). För varje fråga: skriv av `explain`
TECKEN FÖR TECKEN och sätt in markeringar. Ändra, lägg till eller ta bort inget annat, inte heller mellanslag, radbrytningar,
citattecken (” är inte "), minustecken (− är inte -) eller mellanrum i tal. Ett skript tar bort markeringarna och kräver exakt likhet.

En markering inleder en del som räcker till nästa markering. Texten ska börja med en markering.

- `⟦t⟧` text i lösningen: varför det rätta svaret är rätt. Nytt `⟦t⟧` = nytt stycke/steg. En tanke per stycke, helst 1–2 meningar.
- `⟦m⟧` en uträkning eller ekvation som ska stå på egen rad. Hela uttrycket, aldrig en avhuggen potens, ett halvt bråk eller en
  halv likhet. Använd det för de bärande räkningarna. Korta uppgifter som "a = 6" får stå kvar i texten. Texten före och efter
  ska gå att läsa ("Pythagoras sats ger" ⟦m⟧ "a² + b² = 100," ⟦t⟧ "alltså …"). Bryt inte upp en mening i småbitar.
- `⟦e⟧` exempelmening för ett ord (ORD), citatet med citattecken. Bara när det står ett helt exempel.
- `⟦s⟧` slutsatsen, när den står som en egen mening eller sats ("Alltså är II större.", "Tillräcklig information erhålls …").
- `⟦f:B⟧` varför ett fel alternativ är fel eller lockar. Flera alternativ i samma mening: `⟦f:B,D⟧`. Dela aldrig en mening så att en
  bit blir obegriplig. Meningar som hänger ihop med "det", "detta", "den", "däremot" hör till samma del som det de syftar på.
  Ange bara bokstäver som texten faktiskt handlar om, aldrig den rätta. Handlar delen om ett misstag utan att det går att säga
  vilket alternativ: `⟦f⟧`. Ett tal i texten kan vara ett mellanled och inte ett alternativ, läs noga.
- Handlar en mening om både det rätta och ett fel svar och inte går att dela: `⟦t⟧`.

NOG: varje rad som börjar (1), (2), Tillsammans eller Kontroll börjar med en ny markering. Radbrytningarna ska vara kvar.
Går en text inte att dela säkert: hela texten som ett enda `⟦t⟧`. Tvinga inget.

Tveksamma fall, avgjorda i provet på 80 frågor:

- Säger en mening att fallet där I är lika med, större eller mindre än II är uteslutet, och finns bara för att utesluta alternativ:
  `⟦f:…⟧` med de alternativen. "Det finns inga okända, så informationen räcker" är `⟦f:D⟧`. Behövs meningen för att nå rätt svar: `⟦t⟧`.
- Säger slutsatsen också att flera alternativ faller ("jämförelsen kan gå åt båda hållen"): `⟦s⟧`.
- En kort sista uträkning som är själva svaret: `⟦s⟧`. En lång uträkning på slutet: `⟦m⟧`.
- En sammanfattande mening ("Därför …", "alltså …", "therefore …") som slår fast det rätta svaret: `⟦s⟧`.
- Nämner texten två fel ord i samma mening och de inte går att skilja åt: en gemensam `⟦f:B,D⟧`, inte två.

Utdata: JSON, ett objekt { "id": "markerad text", … } med alla frågor.
