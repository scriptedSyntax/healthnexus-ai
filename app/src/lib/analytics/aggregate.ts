// Pure aggregation helpers. Country / multi-region summaries are population-weighted using the
// supplied regional populations: sum(metric * population_thousands) / sum(population_thousands),
// skipping rows where the metric is missing.
import { METRICS } from "../data/metrics";
import { PHASES, type PhaseKey } from "../data/phases";
import type { HealthPerformance, PerfMetric, Workforce, WorkforceMetric } from "../data/types";
import type { Scope } from "./scope";

export function wmean<T>(rows: readonly T[], value: (r: T) => number | null | undefined, weight: (r: T) => number): number | null {
  let s = 0;
  let w = 0;
  for (const r of rows) {
    const v = value(r);
    if (v == null || !Number.isFinite(v)) continue;
    const wt = weight(r);
    if (!(wt > 0)) continue;
    s += v * wt;
    w += wt;
  }
  return w > 0 ? s / w : null;
}

export function mean(values: Array<number | null | undefined>): number | null {
  const v = values.filter((x): x is number => x != null && Number.isFinite(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

export function median(values: Array<number | null | undefined>): number | null {
  const v = values.filter((x): x is number => x != null && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid]! : (v[mid - 1]! + v[mid]!) / 2;
}

function groupBy<T, K>(rows: readonly T[], key: (r: T) => K): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const r of rows) {
    const k = key(r);
    const list = m.get(k);
    if (list) list.push(r);
    else m.set(k, [r]);
  }
  return m;
}

const weightOf = (scope: Scope) => (r: { system_id: number }) => scope.pop.get(r.system_id) ?? 0;

export interface SeriesPoint {
  date_id: number;
  label: string;
  phase: PhaseKey | null;
  value: number | null;
}

export function quarterlySeries(scope: Scope, metric: PerfMetric, rows: HealthPerformance[] = scope.perf, dates = scope.dates): SeriesPoint[] {
  const byDate = groupBy(rows, (r) => r.date_id);
  return dates.map((d) => ({
    date_id: d.date_id,
    label: d.year_quarter,
    phase: scope.phaseByDate.get(d.date_id) ?? null,
    value: wmean(byDate.get(d.date_id) ?? [], (r) => r[metric], weightOf(scope)),
  }));
}

/** One row per quarter with a column per country id ("c<id>"). */
export function countryQuarterly(scope: Scope, metric: PerfMetric, countryIds: number[]) {
  const byKey = groupBy(scope.perf, (r) => `${r.date_id}:${r.country_id}`);
  return scope.dates.map((d) => {
    const row: Record<string, string | number | null> = { label: d.year_quarter };
    for (const id of countryIds) row[`c${id}`] = wmean(byKey.get(`${d.date_id}:${id}`) ?? [], (r) => r[metric], weightOf(scope));
    return row;
  });
}

export interface YearPoint {
  year: number;
  value: number | null;
}

/** Annual mean of a quarterly metric (all quarters of that year in scope, population-weighted). */
export function annualPerf(scope: Scope, metric: PerfMetric): YearPoint[] {
  const byYear = groupBy(scope.perf, (r) => scope.dateById.get(r.date_id)?.year ?? 0);
  return scope.years.map((year) => ({ year, value: wmean(byYear.get(year) ?? [], (r) => r[metric], weightOf(scope)) }));
}

/** Annual workforce observation by survey_year (population-weighted across regions). */
export function annualWorkforce(scope: Scope, metric: WorkforceMetric, rows: Workforce[] = scope.workforce): YearPoint[] {
  const byYear = groupBy(rows, (r) => r.survey_year);
  return [...byYear.keys()].sort((a, b) => a - b).map((year) => ({ year, value: wmean(byYear.get(year) ?? [], (r) => r[metric], weightOf(scope)) }));
}

/**
 * Year-aligned workforce ↔ performance pairs. Joins workforce.survey_year to performance year
 * on the same system_id; the quarterly metric is averaged to the year — the annual workforce
 * value is never copied onto quarters.
 */
export function alignWorkforceToYear(scope: Scope, wMetric: WorkforceMetric, pMetric: PerfMetric, year: number) {
  const perfBySystem = groupBy(
    scope.geoPerf.filter((p) => scope.dateById.get(p.date_id)?.year === year),
    (r) => r.system_id,
  );
  return scope.geoWorkforce
    .filter((w) => w.survey_year === year)
    .map((w) => {
      const s = scope.systemById.get(w.system_id);
      return {
        system_id: w.system_id,
        label: s?.system_name ?? `Region ${w.system_id}`,
        country: scope.countryById.get(w.country_id)?.country_name ?? "",
        x: w[wMetric],
        y: mean((perfBySystem.get(w.system_id) ?? []).map((r) => r[pMetric])),
      };
    })
    .filter((p) => p.x != null && p.y != null) as Array<{ system_id: number; label: string; country: string; x: number; y: number }>;
}

export type PerfValues = Record<PerfMetric, number | null>;
export type WorkforceValues = Record<WorkforceMetric, number | null>;

const PERF_KEYS = Object.keys(METRICS).filter((k) => METRICS[k as PerfMetric].source === "fact_health_performance.csv") as PerfMetric[];
const WF_KEYS = Object.keys(METRICS).filter((k) => METRICS[k as WorkforceMetric].source === "workforce.csv") as WorkforceMetric[];

export interface RegionRow {
  system_id: number;
  system_code: string;
  system_name: string;
  country_id: number;
  country_name: string;
  area_type: string;
  population_thousands: number | null;
  hospitals_count: number | null;
  perf: PerfValues;
  workforce: WorkforceValues;
  workforceYear: number | null;
}

/** Region rows: period average of each quarterly metric; workforce from the latest survey year in scope. */
export function regionRows(scope: Scope): RegionRow[] {
  const perfBy = groupBy(scope.perf, (r) => r.system_id);
  const wfBy = groupBy(scope.workforce, (r) => r.system_id);
  return scope.systems.map((s) => {
    const rows = perfBy.get(s.system_id) ?? [];
    const wf = (wfBy.get(s.system_id) ?? []).sort((a, b) => b.survey_year - a.survey_year)[0];
    const perf = Object.fromEntries(PERF_KEYS.map((k) => [k, mean(rows.map((r) => r[k]))])) as PerfValues;
    const workforce = Object.fromEntries(WF_KEYS.map((k) => [k, wf ? wf[k] : null])) as WorkforceValues;
    return {
      system_id: s.system_id,
      system_code: s.system_code,
      system_name: s.system_name,
      country_id: s.country_id,
      country_name: scope.countryById.get(s.country_id)?.country_name ?? "—",
      area_type: s.area_type,
      population_thousands: s.population_thousands,
      hospitals_count: s.hospitals_count,
      perf,
      workforce,
      workforceYear: wf?.survey_year ?? null,
    };
  });
}

export interface CountryRow {
  country_id: number;
  country_name: string;
  iso3: string;
  who_region: string;
  income_group: string;
  healthcare_model: string;
  regions: number;
  perf: PerfValues;
  workforce: WorkforceValues;
  workforceYear: number | null;
}

/** Country rows: population-weighted using supplied population values over all region-quarters. */
export function countryRows(scope: Scope): CountryRow[] {
  const perfBy = groupBy(scope.perf, (r) => r.country_id);
  const latestYear = scope.workforce.reduce((m, w) => Math.max(m, w.survey_year), -Infinity);
  const wfBy = groupBy(scope.workforce.filter((w) => w.survey_year === latestYear), (r) => r.country_id);
  const regionCount = groupBy(scope.systems, (s) => s.country_id);
  return scope.countries
    .filter((c) => regionCount.has(c.country_id))
    .map((c) => {
      const rows = perfBy.get(c.country_id) ?? [];
      const wf = wfBy.get(c.country_id) ?? [];
      return {
        country_id: c.country_id,
        country_name: c.country_name,
        iso3: c.iso3,
        who_region: c.who_region,
        income_group: c.income_group,
        healthcare_model: c.healthcare_model,
        regions: regionCount.get(c.country_id)?.length ?? 0,
        perf: Object.fromEntries(PERF_KEYS.map((k) => [k, wmean(rows, (r) => r[k], weightOf(scope))])) as PerfValues,
        workforce: Object.fromEntries(WF_KEYS.map((k) => [k, wmean(wf, (r) => r[k], weightOf(scope))])) as WorkforceValues,
        workforceYear: Number.isFinite(latestYear) ? latestYear : null,
      };
    });
}

export interface PhaseSummary {
  phase: PhaseKey;
  range: string;
  value: number | null;
  deltaVsBaseline: number | null;
  quarters: number;
}

/** Phase means over the geography in scope (all quarters, ignoring the period filter). */
export function phaseSummary(scope: Scope, metric: PerfMetric): PhaseSummary[] {
  const byPhase = groupBy(scope.geoPerf, (r) => scope.phaseByDate.get(r.date_id) ?? null);
  const base = wmean(byPhase.get("Pre-Pandemic") ?? [], (r) => r[metric], weightOf(scope));
  return PHASES.map((p) => {
    const v = wmean(byPhase.get(p.key) ?? [], (r) => r[metric], weightOf(scope));
    return {
      phase: p.key,
      range: p.range,
      value: v,
      deltaVsBaseline: v != null && base != null ? v - base : null,
      quarters: scope.allDates.filter((d) => scope.phaseByDate.get(d.date_id) === p.key).length,
    };
  });
}

export interface RecoveryRow {
  system_id: number;
  system_name: string;
  country_name: string;
  area_type: string;
  baseline: number | null;
  acute: number | null;
  latest: number | null;
  gap: number | null;
}

/** Per-region pre-pandemic baseline vs acute vs post-pandemic mean for a metric. */
export function recoveryProfile(scope: Scope, metric: PerfMetric): RecoveryRow[] {
  const by = groupBy(scope.geoPerf, (r) => `${r.system_id}:${scope.phaseByDate.get(r.date_id)}`);
  return scope.systems.map((s) => {
    const m = (p: PhaseKey) => mean((by.get(`${s.system_id}:${p}`) ?? []).map((r) => r[metric]));
    const baseline = m("Pre-Pandemic");
    const latest = m("Post-Pandemic");
    return {
      system_id: s.system_id,
      system_name: s.system_name,
      country_name: scope.countryById.get(s.country_id)?.country_name ?? "—",
      area_type: s.area_type,
      baseline,
      acute: m("Acute Pandemic"),
      latest,
      gap: baseline != null && latest != null ? latest - baseline : null,
    };
  });
}

export interface Kpi {
  key: string;
  metric: PerfMetric | WorkforceMetric;
  label: string;
  value: number | null;
  change: number | null;
  changeLabel: string;
  context: string;
  grain: "Quarterly" | "Annual";
}

export function overviewKpis(scope: Scope): Kpi[] {
  const datesWithData = scope.dates.filter((d) => scope.perf.some((p) => p.date_id === d.date_id));
  const latest = datesWithData[datesWithData.length - 1];
  const first = datesWithData[0];
  const at = (d: typeof latest) => scope.perf.filter((p) => p.date_id === d?.date_id);
  const latestRows = at(latest);
  const firstRows = at(first);
  const w = weightOf(scope);
  const q = (metric: PerfMetric, label: string): Kpi => {
    const v = wmean(latestRows, (r) => r[metric], w);
    const f = wmean(firstRows, (r) => r[metric], w);
    return { key: metric, metric, label, value: v, change: v != null && f != null && first !== latest ? v - f : null, changeLabel: `vs ${first?.year_quarter ?? "—"}`, context: latest?.year_quarter ?? "—", grain: "Quarterly" };
  };
  const waitLatest = median(regionValues(latestRows, "elective_wait_weeks"));
  const waitFirst = median(regionValues(firstRows, "elective_wait_weeks"));
  const latestYear = latest?.year;
  const spendRows = scope.perf.filter((p) => scope.dateById.get(p.date_id)?.year === latestYear);
  const spendPrevRows = scope.perf.filter((p) => scope.dateById.get(p.date_id)?.year === (latestYear ?? 0) - 1);
  const spend = wmean(spendRows, (r) => r.health_spend_per_capita_usd, w);
  const spendPrev = wmean(spendPrevRows, (r) => r.health_spend_per_capita_usd, w);
  const wfYears = annualWorkforce(scope, "vacancy_rate_pct");
  const wLatest = wfYears[wfYears.length - 1];
  const wPrev = wfYears[wfYears.length - 2];
  return [
    q("beds_per_1000", "Beds per 1,000"),
    q("icu_occupancy_pct", "ICU occupancy"),
    q("ed_4hr_pct", "ED within 4 hours"),
    { key: "median_wait", metric: "elective_wait_weeks", label: "Median elective wait", value: waitLatest, change: waitLatest != null && waitFirst != null && first !== latest ? waitLatest - waitFirst : null, changeLabel: `vs ${first?.year_quarter ?? "—"}`, context: `${latest?.year_quarter ?? "—"} · median of regions`, grain: "Quarterly" },
    { key: "vacancy", metric: "vacancy_rate_pct", label: "Workforce vacancy rate", value: wLatest?.value ?? null, change: wLatest?.value != null && wPrev?.value != null ? wLatest.value - wPrev.value : null, changeLabel: `vs ${wPrev?.year ?? "—"}`, context: `Annual survey ${wLatest?.year ?? "—"}`, grain: "Annual" },
    { key: "spend", metric: "health_spend_per_capita_usd", label: "Health spend per capita", value: spend, change: spend != null && spendPrev != null ? spend - spendPrev : null, changeLabel: `vs ${(latestYear ?? 0) - 1}`, context: `${latestYear ?? "—"} average · annualised`, grain: "Quarterly" },
  ];
}

function regionValues(rows: HealthPerformance[], metric: PerfMetric) {
  return rows.map((r) => r[metric]);
}

export interface Thresholds {
  icu: number;
  wait: number;
  ed: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = { icu: 85, wait: 18, ed: 75 };

export type ScreeningLevel = "review" | "watch" | "ok";

/** Screening flags — user-adjustable thresholds for triage, not clinical standards. */
export function screen(perf: Pick<PerfValues, "icu_occupancy_pct" | "elective_wait_weeks" | "ed_4hr_pct">, t: Thresholds = DEFAULT_THRESHOLDS): { level: ScreeningLevel; flags: string[] } {
  const flags: string[] = [];
  if ((perf.icu_occupancy_pct ?? 0) >= t.icu) flags.push("ICU occupancy");
  if ((perf.elective_wait_weeks ?? 0) >= t.wait) flags.push("Elective wait");
  if (perf.ed_4hr_pct != null && perf.ed_4hr_pct < t.ed) flags.push("ED 4-hour");
  return { level: flags.length >= 2 ? "review" : flags.length === 1 ? "watch" : "ok", flags };
}

/** Simple pressure score for ranking only: distance above/below the screening thresholds. */
export function pressureScore(perf: PerfValues, t: Thresholds = DEFAULT_THRESHOLDS) {
  return ((perf.icu_occupancy_pct ?? 0) / t.icu) + ((perf.elective_wait_weeks ?? 0) / t.wait) + (t.ed / Math.max(1, perf.ed_4hr_pct ?? t.ed));
}
