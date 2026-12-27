import type { Metadata } from "next";
import { Disclosure } from "@/components/disclosure";
import { ReadingLibrary } from "@/components/reading-library";
import { READING_METHOD } from "@/lib/reading-library";

export const metadata: Metadata = {
  title: "Läsbibliotek",
  description:
    "Sakprosatexter för HP-träning med ORD-ord, konnektorer och sammanfattning.",
};

export default function ReadingLibraryPage() {
  return (
    <div className="space-y-8 sm:space-y-10">
      <div>
        <h1 className="text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
          Läsbibliotek
        </h1>
        <p className="mt-3 max-w-2xl text-[var(--ink-muted)]">
          Egna sakprosatexter för HP-träning — inte kopior av tidnings- eller UHR-texter.
        </p>
      </div>

      <ReadingLibrary />

      <Disclosure title="Läsmetoden" subtitle={`${READING_METHOD.length} råd`}>
        <ul className="space-y-2.5">
          {READING_METHOD.map((m) => (
            <li
              key={m}
              className="flex gap-2 text-sm leading-relaxed text-[var(--ink-soft)]"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
              <span>{m}</span>
            </li>
          ))}
        </ul>
      </Disclosure>
    </div>
  );
}
