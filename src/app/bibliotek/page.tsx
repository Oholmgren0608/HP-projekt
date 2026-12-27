import { PageTop } from "@/components/fjall/page-top";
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
      <PageTop title="Läsbibliotek">
          Egna sakprosatexter för HP-träning — inte kopior av tidnings- eller UHR-texter.
        </PageTop>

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
