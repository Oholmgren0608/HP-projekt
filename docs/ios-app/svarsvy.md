# Bättre svar och förklaringar i appen – plan

Status: **godkänd av Marcus 2026-12-27.** Alla fyra stegen är byggda och alla 1 529 förklaringar är uppdelade.
Kvar: prov på en riktig iPhone med VoiceOver, och läsning av ett urval per delprov av en människa.
Genomgånget med Codex i två omgångar.

## Problemet

1. Förklaringen är en enda textmassa. Lösning, uträkning och "varför de andra är fel" ligger i samma stycke. Av appens
   1 529 frågor har bara NOG (199) radbrytningar. Medianen är 380–630 tecken per delprov, som mest omkring 1 000.
2. Hela texten står på en röd eller grön platta och är tung att läsa.
3. Efter svaret rullar skärmen till slutet, så början av förklaringen kan hamna utanför (`practice-session.tsx`, `repetition.tsx`).
4. Resultatet av ett provpass visar alla 40 frågor helt utfällda. Det är svårt att hitta sina fel.
5. Repetitionen har en egen, enklare svarsruta utan "rätt" eller "fel".
6. Bråk och uträkningar står mitt i löptexten.

## Så ska det bli

**Efter ett svar**, i ett vanligt kort. Grönt och rött används bara i rubriken och på alternativen.

1. "Rätt!" eller "Fel. Rätt svar är C", med svaret utskrivet. Obesvarad fråga får neutral färg.
2. **Så löser du den:** korta steg, uträkningar på egna rader och svaret sist.
3. **Varför inte B?** Bara om eleven valde fel: förklaringen till just det valet, utfälld.
4. **De andra alternativen:** hopfällt.

Rätt svar visar också lösningen, eftersom man ofta gissar rätt. Skärmen rullar så att rubriken syns överst.

| Delprov | Anpassning |
|---|---|
| ORD | Betydelsen först, exempelmeningen på egen rad, sedan de andra orden |
| MEK, LÄS, ELF | Kort resonemang i stycken, sedan det valda alternativet |
| XYZ, DTK | Steg med uträkningar på egna rader |
| KVA | Resonemanget och sedan slutsatsen om I och II |
| NOG | Egna rutor för (1), (2) och Tillsammans, med "Räcker" eller "Räcker inte" |

**Resultat:** poäng, sedan filtren Fel, Obesvarade och Alla. En kort rad per fråga öppnar frågan med samma svarsvy och
knappen "Nästa fel". Frågan öppnas i ett blad ovanpå, så listan behåller sin plats.

**Repetition:** samma svarsvy. "Visa svar" utan eget val visar lösningen neutralt.

## Innehållet: samma ord, bättre ordnade

En AI delar in den befintliga texten i delar (svar, steg, uträkning, fel alternativ, slutsats). **Inga ord skrivs om.**

- Texten sparas med markeringar mellan delarna (`scripts/forklaringar/README.md`). Ett skript kontrollerar att texten utan
  markeringar är exakt originalet.
- En andra AI gör kopplingen till alternativen på egen hand. Skillnader går till en människa.
- En mening om flera alternativ visas en gång, med alla bokstäverna. Meningar som hör ihop ("detta", "den") hålls ihop.
- Går texten inte att dela säkert visas den som i dag, men i det nya kortet.
- Människa granskar ett urval per delprov, alla skillnader och alla tveksamma fall.

**Lagring:** en fil i repot, byggd för appens frågor. Varje post har ett fingeravtryck av fråga, underlag, alternativ i ordning,
rätt svar och förklaring. Stämmer det inte visas vanlig text. Ingen migration och ingen ändring av RLS, publiceringsregler
eller webbplatsen. Webben kan använda samma fil senare. Koden som tolkar filen ligger i `src/lib` med tester.

**Inte nu:** nyskrivna sammanfattningar, "Visa i texten" och nya bilder. Det är nytt innehåll och kräver full granskning.

## Steg

1. **Svarsvyn:** nytt kort, rullning, märkning av alternativen och samma vy i repetitionen. Hjälper direkt, även utan delad text.
2. **Resultatlistan:** filter, korta rader och en fråga i taget.
3. **Prov på 80 frågor** (10 per delprov): delad text och visning per delprov. Marcus tittar innan vi fortsätter.
4. **Resten av frågorna**, med kontroller och granskning.

## Klart när

- 16 fasta frågor (2 per delprov, även svåra) har före- och efterbilder i ljust och mörkt läge och med stor text.
- Rubriken och lösningens början syns utan att rulla efter ett svar på en liten iPhone.
- Uträkningar klipps inte med största textstorleken, och VoiceOver läser i rätt ordning.
- Inget ord skiljer sig från originalet och inget fel alternativ är kopplat till det rätta svaret (automatiska tester).
- 3–5 elever läser en förklaring och löser sedan en liknande fråga, direkt och dagen efter. Det visar om vyn går att förstå,
  men bevisar inte att man lär sig mer.
