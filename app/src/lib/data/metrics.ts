import type { PerfMetric, WorkforceMetric } from "./types";

export type MetricKey = PerfMetric | WorkforceMetric;

export interface MetricDef {
  key: MetricKey;
  label: string;
  unit: string;
  shortUnit: string;
  description: string;
  source: "fact_health_performance.csv" | "workforce.csv";
  grain: "Quarterly" | "Annual";
  decimals: number;
  direction: "higher-worse" | "higher-better" | "neutral";
  note?: string;
}

const P = "fact_health_performance.csv" as const;
const W = "workforce.csv" as const;

export const METRICS: Record<MetricKey, MetricDef> = {
  beds_per_1000: { key: "beds_per_1000", label: "Beds per 1,000", unit: "beds per 1,000 population", shortUnit: "/1k", description: "Available hospital beds per 1,000 resident population.", source: P, grain: "Quarterly", decimals: 2, direction: "neutral" },
  icu_occupancy_pct: { key: "icu_occupancy_pct", label: "ICU occupancy", unit: "% of ICU beds occupied", shortUnit: "%", description: "Share of intensive care beds occupied during the quarter.", source: P, grain: "Quarterly", decimals: 1, direction: "higher-worse" },
  ed_4hr_pct: { key: "ed_4hr_pct", label: "ED 4-hour performance", unit: "% of attendances", shortUnit: "%", description: "Emergency department patients admitted, transferred or discharged within four hours.", source: P, grain: "Quarterly", decimals: 1, direction: "higher-better" },
  elective_wait_weeks: { key: "elective_wait_weeks", label: "Elective waiting time", unit: "weeks", shortUnit: "wks", description: "Waiting time for planned (elective) treatment.", source: P, grain: "Quarterly", decimals: 1, direction: "higher-worse" },
  excess_mortality_per_100k: { key: "excess_mortality_per_100k", label: "Excess mortality", unit: "deaths per 100,000", shortUnit: "/100k", description: "Deaths above the expected baseline per 100,000 population.", source: P, grain: "Quarterly", decimals: 1, direction: "higher-worse", note: "Baseline method is not specified in the source files." },
  mortality_per_1000: { key: "mortality_per_1000", label: "Mortality rate", unit: "deaths per 1,000", shortUnit: "/1k", description: "All-cause deaths per 1,000 population.", source: P, grain: "Quarterly", decimals: 2, direction: "higher-worse", note: "Crude rate — not age-adjusted, so populations with older age profiles appear higher." },
  readmission_30d_pct: { key: "readmission_30d_pct", label: "30-day readmission", unit: "% of discharges", shortUnit: "%", description: "Patients readmitted within 30 days of discharge.", source: P, grain: "Quarterly", decimals: 1, direction: "higher-worse" },
  avg_length_of_stay_days: { key: "avg_length_of_stay_days", label: "Average length of stay", unit: "days", shortUnit: "days", description: "Mean inpatient length of stay.", source: P, grain: "Quarterly", decimals: 1, direction: "neutral" },
  cardiovascular_prevalence_pct: { key: "cardiovascular_prevalence_pct", label: "Cardiovascular prevalence", unit: "% of population", shortUnit: "%", description: "Population share living with cardiovascular disease.", source: P, grain: "Quarterly", decimals: 1, direction: "higher-worse", note: "Crude prevalence; age standardisation not stated in source." },
  diabetes_prevalence_pct: { key: "diabetes_prevalence_pct", label: "Diabetes prevalence", unit: "% of population", shortUnit: "%", description: "Population share living with diabetes.", source: P, grain: "Quarterly", decimals: 1, direction: "higher-worse", note: "Crude prevalence; age standardisation not stated in source." },
  cancer_incidence_per_100k: { key: "cancer_incidence_per_100k", label: "Cancer incidence", unit: "new cases per 100,000", shortUnit: "/100k", description: "New cancer diagnoses per 100,000 population.", source: P, grain: "Quarterly", decimals: 0, direction: "higher-worse", note: "Standardisation not stated in source; treat as crude." },
  respiratory_illness_pct: { key: "respiratory_illness_pct", label: "Respiratory illness", unit: "% of population", shortUnit: "%", description: "Population share with reported respiratory illness in the quarter.", source: P, grain: "Quarterly", decimals: 1, direction: "higher-worse" },
  health_spend_per_capita_usd: { key: "health_spend_per_capita_usd", label: "Health spend per capita", unit: "current USD, annualised", shortUnit: "USD", description: "Health expenditure per person, expressed as an annualised value in current US dollars.", source: P, grain: "Quarterly", decimals: 0, direction: "neutral" },
  doctors_per_1000: { key: "doctors_per_1000", label: "Doctors per 1,000", unit: "per 1,000 population", shortUnit: "/1k", description: "Practising doctors per 1,000 population.", source: W, grain: "Annual", decimals: 2, direction: "higher-better" },
  nurses_per_1000: { key: "nurses_per_1000", label: "Nurses per 1,000", unit: "per 1,000 population", shortUnit: "/1k", description: "Practising nurses per 1,000 population.", source: W, grain: "Annual", decimals: 2, direction: "higher-better" },
  vacancy_rate_pct: { key: "vacancy_rate_pct", label: "Vacancy rate", unit: "% of funded posts", shortUnit: "%", description: "Funded clinical posts that are unfilled.", source: W, grain: "Annual", decimals: 1, direction: "higher-worse" },
  burnout_index: { key: "burnout_index", label: "Burnout index", unit: "index score (0–100)", shortUnit: "idx", description: "Survey-based staff burnout score; higher means more reported burnout.", source: W, grain: "Annual", decimals: 1, direction: "higher-worse" },
  international_recruit_pct: { key: "international_recruit_pct", label: "International recruits", unit: "% of new hires", shortUnit: "%", description: "Share of new clinical hires recruited internationally.", source: W, grain: "Annual", decimals: 1, direction: "neutral" },
};

export const CAPACITY_METRICS: PerfMetric[] = ["beds_per_1000", "icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks", "avg_length_of_stay_days", "readmission_30d_pct"];
export const OUTCOME_METRICS: PerfMetric[] = ["excess_mortality_per_100k", "mortality_per_1000", "readmission_30d_pct", "cardiovascular_prevalence_pct", "diabetes_prevalence_pct", "cancer_incidence_per_100k", "respiratory_illness_pct"];
export const WORKFORCE_METRICS: WorkforceMetric[] = ["doctors_per_1000", "nurses_per_1000", "vacancy_rate_pct", "burnout_index", "international_recruit_pct"];
export const OVERVIEW_TREND_METRICS: PerfMetric[] = ["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks", "beds_per_1000", "health_spend_per_capita_usd"];
export const ALL_PERF_METRICS: PerfMetric[] = [...CAPACITY_METRICS.filter((m) => m !== "readmission_30d_pct"), ...OUTCOME_METRICS, "health_spend_per_capita_usd"];

export function formatNumber(v: number | null | undefined, decimals = 1): string {
  if (v == null || !Number.isFinite(v)) return "—";
  return v.toLocaleString("en-GB", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function formatValue(v: number | null | undefined, key: MetricKey, withUnit = true): string {
  const def = METRICS[key];
  if (v == null || !Number.isFinite(v)) return "—";
  if (key === "health_spend_per_capita_usd") return `$${formatNumber(v, 0)}`;
  const n = formatNumber(v, def.decimals);
  if (!withUnit) return n;
  return def.shortUnit === "%" ? `${n}%` : `${n} ${def.shortUnit}`;
}
