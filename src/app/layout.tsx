import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AppShell } from "@/components/app-shell";
import { ScoresProvider } from "@/components/scores-context";
import { AuthProvider } from "@/lib/supabase/auth-context";
import { StudiehjalpAccessProvider } from "@/lib/studiehjalp/access";
import { PreferencesProvider } from "@/lib/preferences";
import { GamificationProvider } from "@/lib/gamification/provider";
import { CelebrationLayer } from "@/components/gamification/celebration-layer";
import "./globals.css";
import "./fjall.css";

// IBM Plex Sans ligger i repot (OFL, se fonts/OFL.txt) så att bygget inte
// behöver nå Google Fonts.
const sans = localFont({
  // Får inte heta --font-sans: Tailwind-temats --font-sans i globals.css pekar på
  // den här variabeln, och med samma namn refererar värdet till sig självt. Då
  // blir hela font-family-deklarationen ogiltig så fort next/fonts klass inte
  // vinner kaskaden, och texten faller tillbaka på Times New Roman.
  variable: "--font-body",
  src: [
    { path: "./fonts/IBMPlexSans-400.ttf", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexSans-500.ttf", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexSans-600.ttf", weight: "600", style: "normal" },
  ],
});

// Fjäll (fjall.css): rubriker och text på Översikten och i menyn. Också i repot (OFL).
const fjallDisplay = localFont({
  variable: "--font-fjall-display",
  src: "./fonts/Fredoka-latin.woff2",
  weight: "300 700",
});
const fjallBody = localFont({
  variable: "--font-fjall-body",
  src: "./fonts/Nunito-latin.woff2",
  weight: "200 1000",
});

export const metadata: Metadata = {
  title: {
    default: "HP Topp — Studieplan för Högskoleprovet",
    template: "%s · HP Topp",
  },
  description:
    "Öva på alla åtta delprov i högskoleprovet, se vilka du ska fokusera på och följ hur det går. Gratis och utan konto.",
  other: {
    // Be Dark Reader att hoppa över sidan — tillägget lägger annars till
    // data-darkreader-*-attribut som ger hydreringsvarningar (se scriptet).
    "darkreader-lock": "",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="sv"
      suppressHydrationWarning
      className={`${sans.variable} ${fjallDisplay.variable} ${fjallBody.variable} h-full antialiased`}
    >
      <head>
        {/* Sätt tema-klassen innan första målningen — undviker ljust flimmer
            i mörkt läge. Körs i <head> direkt, inte via beforeInteractive. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var stored = localStorage.getItem("hp-lift-theme");
                  var dark = stored === "dark"
                    || ((stored !== "light") && window.matchMedia("(prefers-color-scheme: dark)").matches);
                  if (dark) document.documentElement.classList.add("dark");
                } catch (e) {}
              })();
            `,
          }}
        />
        {/*
          Dark Reader och liknande webbläsartillägg lägger till data-*-attribut
          på elementen innan React hydrerar. Server-HTML:en har inte dessa, så
          React varnar om mismatch. Ta bort attributen — tillägget återskapar
          dem vid behov efteråt, utan nya kontroller. Körs inline i <head>
          direkt, precis som tema-scriptet ovan, i stället för via
          <Script strategy="beforeInteractive"> som kastade React-felet
          "Encountered a script tag" på 404-rutter. Kör även om vid
          DOMContentLoaded så att attribut på body-element hinns med.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                function strip() {
                  try {
                    var all = document.querySelectorAll("*");
                    for (var i = 0; i < all.length; i++) {
                      var attrs = all[i].attributes;
                      for (var j = attrs.length - 1; j >= 0; j--) {
                        var name = attrs[j].name;
                        if (name.indexOf("data-darkreader") === 0) {
                          all[i].removeAttribute(name);
                        }
                      }
                    }
                  } catch (e) {}
                }
                strip();
                if (document.readyState === "loading") {
                  document.addEventListener("DOMContentLoaded", strip);
                }
              })();
            `,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <PreferencesProvider>
          <AuthProvider>
            <StudiehjalpAccessProvider>
              <GamificationProvider>
                <ScoresProvider>
                  <AppShell>{children}</AppShell>
                  <CelebrationLayer />
                </ScoresProvider>
              </GamificationProvider>
            </StudiehjalpAccessProvider>
          </AuthProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
