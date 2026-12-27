/** Delproven att öva på, med beskrivning. Delas av webben och iOS-appen. */
import type { PracticeKind } from "@/lib/practice";
import { SUBTESTS as CATALOG } from "@/lib/subtests";

export type SubTestInfo = {
  id: PracticeKind;
  label: string;
  title: string;
  description: string;
  isReading: boolean; // true for LÄS and ELF only
};

// Names/labels come from src/lib/subtests.ts (single source of truth), keyed
// by the lowercase practice `kind` (e.g. "xyz" -> "Matematisk problemlösning").
const CATALOG_BY_KIND = CATALOG.reduce<Record<string, (typeof CATALOG)[number]>>(
  (acc, subtest) => {
    acc[subtest.kind] = subtest;
    return acc;
  },
  {},
);

function nameFor(kind: PracticeKind): string {
  return CATALOG_BY_KIND[kind]?.name ?? kind;
}

function shortFor(kind: PracticeKind): string {
  return CATALOG_BY_KIND[kind]?.short ?? kind.toUpperCase();
}

export const PRACTICE_OPTIONS: SubTestInfo[] = [
  {
    id: "ord",
    label: shortFor("ord"),
    title: nameFor("ord"),
    description: "Synonymer och betydelser.",
    isReading: false,
  },
  {
    id: "mek",
    label: shortFor("mek"),
    title: nameFor("mek"),
    description: "Konnektorer och ordval i meningar.",
    isReading: false,
  },
  {
    id: "las",
    label: shortFor("las"),
    title: nameFor("las"),
    description: "Svenska texter med frågor.",
    isReading: true,
  },
  {
    id: "elf",
    label: shortFor("elf"),
    title: nameFor("elf"),
    description: "Engelska texter med frågor.",
    isReading: true,
  },
  {
    id: "xyz",
    label: shortFor("xyz"),
    title: nameFor("xyz"),
    description: "Räkning, algebra och geometri.",
    isReading: false,
  },
  {
    id: "kva",
    label: shortFor("kva"),
    title: nameFor("kva"),
    description: "Är kvantitet I eller II störst, eller är de lika?",
    isReading: false,
  },
  {
    id: "nog",
    label: shortFor("nog"),
    title: nameFor("nog"),
    description: "Räcker informationen för att lösa uppgiften?",
    isReading: false,
  },
  {
    id: "dtk",
    label: shortFor("dtk"),
    title: nameFor("dtk"),
    description: "Läs av, jämför och räkna på värden.",
    isReading: false,
  },
];
