import { PageTop } from "@/components/fjall/page-top";
import type { Metadata } from "next";
import { Flashcards } from "@/components/flashcards";
import { OrdModeSwitch } from "@/components/ord-mode-switch";

export const metadata: Metadata = {
  title: "Flashcards",
  description:
    "Träna ORD-ord och konnektorer med flashcards — fel kort kommer oftare tillbaka.",
};

export default function FlashcardsPage() {
  return (
    <div className="space-y-8 sm:space-y-10">
      <PageTop title="ORD-Flashcards">
          Se ordet, säg betydelsen, vänd kortet. Fel kort kommer oftare tillbaka.
        </PageTop>

      <OrdModeSwitch current="flashcards" />

      <Flashcards />
    </div>
  );
}
