import type { Metadata } from "next";
import { ResultsView } from "@/components/results-view";

export const metadata: Metadata = {
  title: "Resultat",
  description:
    "Mata in dina HP-resultat och delprovspoäng och se prioriteringar per delprov och din prognos.",
};

export default function ResultsPage() {
  return <ResultsView />;
}
