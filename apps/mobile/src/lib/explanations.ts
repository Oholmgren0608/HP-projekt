import { explanationParts, type ExplanationPart, type SplitExplanation } from "@/lib/explanation";
import type { ChoiceQuestion } from "@/lib/practice-types";
import split from "../../generated/explanations.json";

const SPLIT = split as Record<string, SplitExplanation>;

export function partsOf(question: ChoiceQuestion): ExplanationPart[] {
  return explanationParts(question, SPLIT[question.id]);
}
