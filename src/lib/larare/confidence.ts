/**
 * Hur säker eleven är på sitt svar. Eleven väljer ett ord; Sherpan får ett tal
 * (0–100), som i lektioner från när eleven drog i ett reglage.
 */
export const CONFIDENCE = [
  { label: "Gissar", value: 25 },
  { label: "Tror det", value: 60 },
  { label: "Säker", value: 90 },
] as const;

export function confidenceLabel(value: number): string {
  if (value < 45) return CONFIDENCE[0].label;
  return value < 80 ? CONFIDENCE[1].label : CONFIDENCE[2].label;
}
