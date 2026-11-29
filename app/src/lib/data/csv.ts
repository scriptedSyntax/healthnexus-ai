// CSV parsing and header validation for the five supported files. Valid uploads are persisted by the server.
import Papa from "papaparse";
import type { Country, DateDim, HealthPerformance, HealthSystem, Workforce } from "./types";

export type FileKey = "country" | "date" | "health_system" | "fact_health_performance" | "workforce";

export interface ParsedMap {
  country: Country[];
  date: DateDim[];
  health_system: HealthSystem[];
  fact_health_performance: HealthPerformance[];
  workforce: Workforce[];
}

export interface FileSpec {
  key: FileKey;
  fileName: string;
  title: string;
  grain: string;
  expectedRows: number;
  headers: string[];
  idColumn: string;
}

export const FILE_SPECS: FileSpec[] = [
  { key: "country", fileName: "country.csv", title: "Country dimension", grain: "One row per country", expectedRows: 32, idColumn: "country_id", headers: ["country_id", "iso3", "country_name", "who_region", "income_group", "is_oecd_member", "is_eu_member", "healthcare_model", "population_millions"] },
  { key: "date", fileName: "date.csv", title: "Date dimension", grain: "One row per quarter", expectedRows: 28, idColumn: "date_id", headers: ["date_id", "quarter_start_date", "quarter_end_date", "year", "quarter", "year_quarter", "uk_fiscal_year", "pandemic_phase", "is_acute_pandemic"] },
  { key: "health_system", fileName: "health_system.csv", title: "Health-system regions", grain: "One row per fictional region", expectedRows: 212, idColumn: "system_id", headers: ["system_id", "country_id", "system_code", "system_name", "area_type", "population_thousands", "hospitals_count"] },
  { key: "fact_health_performance", fileName: "fact_health_performance.csv", title: "Health performance facts", grain: "Region × quarter", expectedRows: 5936, idColumn: "perf_id", headers: ["perf_id", "system_id", "country_id", "date_id", "beds_per_1000", "icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks", "excess_mortality_per_100k", "mortality_per_1000", "readmission_30d_pct", "avg_length_of_stay_days", "cardiovascular_prevalence_pct", "diabetes_prevalence_pct", "cancer_incidence_per_100k", "respiratory_illness_pct", "health_spend_per_capita_usd"] },
  { key: "workforce", fileName: "workforce.csv", title: "Workforce survey", grain: "Region × year (annual)", expectedRows: 1484, idColumn: "workforce_id", headers: ["workforce_id", "system_id", "country_id", "date_id", "survey_year", "doctors_per_1000", "nurses_per_1000", "vacancy_rate_pct", "burnout_index", "international_recruit_pct"] },
];

export interface ValidationResult<K extends FileKey = FileKey> {
  ok: boolean;
  rows: ParsedMap[K];
  rowCount: number;
  errors: string[];
  warnings: string[];
}

type Raw = Record<string, string | undefined>;

const num = (v: string | undefined): number | null => {
  if (v == null) return null;
  const t = v.trim();
  if (t === "" || t.toLowerCase() === "na" || t.toLowerCase() === "null") return null;
  const n = Number(t.replace(/^Q/i, ""));
  return Number.isFinite(n) ? n : null;
};
const bool = (v: string | undefined) => ["true", "1", "yes", "y", "t"].includes((v ?? "").trim().toLowerCase());
const str = (v: string | undefined) => (v ?? "").trim();
const id = (v: string | undefined) => num(v) ?? NaN;

const COERCE: { [K in FileKey]: (r: Raw) => ParsedMap[K][number] } = {
  country: (r) => ({ country_id: id(r["country_id"]), iso3: str(r["iso3"]), country_name: str(r["country_name"]), who_region: str(r["who_region"]), income_group: str(r["income_group"]), is_oecd_member: bool(r["is_oecd_member"]), is_eu_member: bool(r["is_eu_member"]), healthcare_model: str(r["healthcare_model"]), population_millions: num(r["population_millions"]) }),
  date: (r) => ({ date_id: id(r["date_id"]), quarter_start_date: str(r["quarter_start_date"]), quarter_end_date: str(r["quarter_end_date"]), year: id(r["year"]), quarter: id(r["quarter"]), year_quarter: str(r["year_quarter"]), uk_fiscal_year: str(r["uk_fiscal_year"]), pandemic_phase: str(r["pandemic_phase"]), is_acute_pandemic: bool(r["is_acute_pandemic"]) }),
  health_system: (r) => ({ system_id: id(r["system_id"]), country_id: id(r["country_id"]), system_code: str(r["system_code"]), system_name: str(r["system_name"]), area_type: str(r["area_type"]), population_thousands: num(r["population_thousands"]), hospitals_count: num(r["hospitals_count"]) }),
  fact_health_performance: (r) => ({ perf_id: id(r["perf_id"]), system_id: id(r["system_id"]), country_id: id(r["country_id"]), date_id: id(r["date_id"]), beds_per_1000: num(r["beds_per_1000"]), icu_occupancy_pct: num(r["icu_occupancy_pct"]), ed_4hr_pct: num(r["ed_4hr_pct"]), elective_wait_weeks: num(r["elective_wait_weeks"]), excess_mortality_per_100k: num(r["excess_mortality_per_100k"]), mortality_per_1000: num(r["mortality_per_1000"]), readmission_30d_pct: num(r["readmission_30d_pct"]), avg_length_of_stay_days: num(r["avg_length_of_stay_days"]), cardiovascular_prevalence_pct: num(r["cardiovascular_prevalence_pct"]), diabetes_prevalence_pct: num(r["diabetes_prevalence_pct"]), cancer_incidence_per_100k: num(r["cancer_incidence_per_100k"]), respiratory_illness_pct: num(r["respiratory_illness_pct"]), health_spend_per_capita_usd: num(r["health_spend_per_capita_usd"]) }),
  workforce: (r) => ({ workforce_id: id(r["workforce_id"]), system_id: id(r["system_id"]), country_id: id(r["country_id"]), date_id: id(r["date_id"]), survey_year: id(r["survey_year"]), doctors_per_1000: num(r["doctors_per_1000"]), nurses_per_1000: num(r["nurses_per_1000"]), vacancy_rate_pct: num(r["vacancy_rate_pct"]), burnout_index: num(r["burnout_index"]), international_recruit_pct: num(r["international_recruit_pct"]) }),
};

/** Validate parsed CSV text against the expected headers for a given file. Pure: used by the UI and tests. */
export function validateCsvText<K extends FileKey>(key: K, text: string): ValidationResult<K> {
  const spec = FILE_SPECS.find((s) => s.key === key)!;
  const errors: string[] = [];
  const warnings: string[] = [];
  const parsed = Papa.parse<Raw>(text.replace(/^\uFEFF/, ""), { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim() });
  const headers = parsed.meta.fields ?? [];
  if (headers.length === 0) {
    return { ok: false, rows: [] as unknown as ParsedMap[K], rowCount: 0, errors: ["The file has no header row or is not valid CSV."], warnings };
  }
  const missing = spec.headers.filter((h) => !headers.includes(h));
  if (missing.length) errors.push(`Missing required column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}.`);
  const extra = headers.filter((h) => !spec.headers.includes(h));
  if (extra.length) warnings.push(`Unexpected column${extra.length > 1 ? "s" : ""} ignored: ${extra.join(", ")}.`);
  const structural = parsed.errors.filter((e) => e.type !== "FieldMismatch");
  if (structural.length) errors.push(`CSV parsing problem near row ${(structural[0]?.row ?? 0) + 2}: ${structural[0]?.message ?? "unknown"}.`);
  if (parsed.errors.some((e) => e.type === "FieldMismatch")) warnings.push("Some rows have a different number of fields than the header.");
  if (missing.length) return { ok: false, rows: [] as unknown as ParsedMap[K], rowCount: parsed.data.length, errors, warnings };

  const rows = parsed.data.map(COERCE[key]) as ParsedMap[K];
  const badIds = (rows as unknown as Array<Record<string, unknown>>).filter((r) => !Number.isFinite(r[spec.idColumn] as number)).length;
  if (badIds) errors.push(`${badIds} row(s) have a missing or non-numeric ${spec.idColumn}.`);
  if (rows.length === 0) errors.push("The file contains a header but no data rows.");
  if (rows.length && rows.length !== spec.expectedRows) warnings.push(`Expected ${spec.expectedRows.toLocaleString()} rows, found ${rows.length.toLocaleString()}.`);
  return { ok: errors.length === 0, rows, rowCount: rows.length, errors, warnings };
}

export async function validateCsvFile<K extends FileKey>(key: K, file: File): Promise<ValidationResult<K>> {
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return { ok: false, rows: [] as unknown as ParsedMap[K], rowCount: 0, errors: [`"${file.name}" is not a .csv file.`], warnings: [] };
  }
  const text = await file.text();
  return validateCsvText(key, text);
}
