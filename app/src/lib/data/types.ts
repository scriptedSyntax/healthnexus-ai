// Schemas for the five supported CSV files. Field names match the CSV headers exactly.

export interface Country {
  country_id: number;
  iso3: string;
  country_name: string;
  who_region: string;
  income_group: string;
  is_oecd_member: boolean;
  is_eu_member: boolean;
  healthcare_model: string;
  population_millions: number | null;
}

export interface DateDim {
  date_id: number;
  quarter_start_date: string;
  quarter_end_date: string;
  year: number;
  quarter: number;
  year_quarter: string;
  uk_fiscal_year: string;
  pandemic_phase: string;
  is_acute_pandemic: boolean;
}

export interface HealthSystem {
  system_id: number;
  country_id: number;
  system_code: string;
  system_name: string;
  area_type: string;
  population_thousands: number | null;
  hospitals_count: number | null;
}

export interface HealthPerformance {
  perf_id: number;
  system_id: number;
  country_id: number;
  date_id: number;
  beds_per_1000: number | null;
  icu_occupancy_pct: number | null;
  ed_4hr_pct: number | null;
  elective_wait_weeks: number | null;
  excess_mortality_per_100k: number | null;
  mortality_per_1000: number | null;
  readmission_30d_pct: number | null;
  avg_length_of_stay_days: number | null;
  cardiovascular_prevalence_pct: number | null;
  diabetes_prevalence_pct: number | null;
  cancer_incidence_per_100k: number | null;
  respiratory_illness_pct: number | null;
  health_spend_per_capita_usd: number | null;
}

export interface Workforce {
  workforce_id: number;
  system_id: number;
  country_id: number;
  date_id: number; // joins to the Q4 row of survey_year in date.csv
  survey_year: number;
  doctors_per_1000: number | null;
  nurses_per_1000: number | null;
  vacancy_rate_pct: number | null;
  burnout_index: number | null;
  international_recruit_pct: number | null;
}

export type PerfMetric = Exclude<keyof HealthPerformance, "perf_id" | "system_id" | "country_id" | "date_id">;
export type WorkforceMetric = Exclude<
  keyof Workforce,
  "workforce_id" | "system_id" | "country_id" | "date_id" | "survey_year"
>;

export interface Dataset {
  countries: Country[];
  dates: DateDim[];
  systems: HealthSystem[];
  performance: HealthPerformance[];
  workforce: Workforce[];
}
