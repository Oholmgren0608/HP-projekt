import type { Metadata } from "next";
import { Flashcards } from "@/components/flashcards";

export const metadata: Metadata = {
  title: "Flashcards",
  description:
    "Träna ORD-ord och konnektorer med flashcards — fel kort kommer oftare tillbaka.",
};

export default function FlashcardsPage() {
  return (
    <div className="space-y-8 sm:space-y-10">
      <div>
        <h1 className="text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
          ORD-Flashcards
        </h1>
        <p className="mt-3 max-w-2xl text-[var(--ink-muted)]">
          Se ordet, säg betydelsen, vänd kortet. Fel kort kommer oftare tillbaka.
        </p>
      </div>

      <Flashcards />
    </div>
  );
}
