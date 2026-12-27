# Loggan

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="hp-topp-logga-mork.svg">
  <img src="hp-topp-logga.svg" alt="HP Topp" height="64">
</picture>

Huvudet på fjällgeten, appens följeslagare, i profil på en blå ruta. Bestämd av Marcus 2026-12-27 (ersatte
bergsklättraren på K2 från 2026-11-20).

## Filer

| Fil | Till vad |
| --- | --- |
| `hp-topp-logga.svg` | Ordbilden (märke + "HP Topp") på ljus bakgrund |
| `hp-topp-logga-mork.svg` | Ordbilden på mörk bakgrund |
| `hp-topp-symbol.svg`, `hp-topp-symbol-mork.svg` | Bara märket, från 24 px och uppåt |
| `hp-topp-symbol-liten.svg` | Större och ljusare get, så att den syns vid 16 px. Samma som `src/app/icon.svg` |
| `hp-topp-app-ikon.svg`, `hp-topp-app-ikon-1024.png` | App-ikon utan rundade hörn (iOS och appbutiker rundar själva). iPhone-appens egen ikon är inte utbytt än |

I appen ritas märket av `LogoMark` (`src/components/logo-mark.tsx`) i sidomenyn och i mobilens toppfält.
Det tar färgerna från temat, så det följer ljust och mörkt läge. Webbläsarfliken och hemskärmen använder
`src/app/icon.svg`, `src/app/favicon.ico` (16, 32 och 48 px) och `src/app/apple-icon.png` (180 px).

## Regler

- **Färger:** rutan är `--brand` (`#2566d8` ljust, `#8db6ff` mörkt) och geten har samma färger som i appen (`--goat-*` i `fjall.css`).
- **Text:** "HP Topp" i ordbilderna är konturer, så de ser likadana ut utan typsnittet. Appen hette HP Lift fram till 2026-11-21.
- **Storlek:** huvudmärket från 24 px. Mindre än så används det lilla märket.
- **Frizon:** minst en fjärdedel av märkets höjd fritt runt loggan.
- **Ändra inte:** sträck, rotera, spegla, färga om eller lägg loggan på en rörig bild. Geten tittar alltid åt vänster.

## Ändra loggan

Geten ritas i `src/components/fjall/goat.tsx` (`GoatBust`) och placeras i rutan i `logo-mark.tsx`. Kör sedan `npm run logga`
(`scripts/logga.ts`), som skriver alla filer ovan och ikonerna i `src/app/`. Testet `src/components/logo-mark.test.ts` larmar om
filerna är gamla. Textkonturerna i ordbilden behålls som de är.
