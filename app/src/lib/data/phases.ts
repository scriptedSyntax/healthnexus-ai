// Documented pandemic phases. Ordinal = year * 4 + quarter so ranges compare simply.
export type PhaseKey = "Pre-Pandemic" | "Acute Pandemic" | "Recovery" | "Post-Pandemic";

export interface PhaseDef {
  key: PhaseKey;
  range: string;
  start: number;
  end: number;
}

export const ord = (year: number, quarter: number) => year * 4 + quarter;

export const PHASES: PhaseDef[] = [
  { key: "Pre-Pandemic", range: "2018 Q1 – 2020 Q1", start: ord(2018, 1), end: ord(2020, 1) },
  { key: "Acute Pandemic", range: "2020 Q2 – 2021 Q3", start: ord(2020, 2), end: ord(2021, 3) },
  { key: "Recovery", range: "2021 Q4 – 2022 Q4", start: ord(2021, 4), end: ord(2022, 4) },
  { key: "Post-Pandemic", range: "2023 Q1 – 2024 Q4", start: ord(2023, 1), end: ord(2024, 4) },
];

export function phaseFor(year: number, quarter: number): PhaseKey | null {
  const o = ord(year, quarter);
  return PHASES.find((p) => o >= p.start && o <= p.end)?.key ?? null;
}

/** Normalise a pandemic_phase label from date.csv; falls back to the documented quarter ranges. */
export function normalisePhase(label: string, year: number, quarter: number): PhaseKey | null {
  const s = label.toLowerCase();
  if (s.includes("pre")) return "Pre-Pandemic";
  if (s.includes("acute")) return "Acute Pandemic";
  if (s.includes("recover")) return "Recovery";
  if (s.includes("post")) return "Post-Pandemic";
  return phaseFor(year, quarter);
}
