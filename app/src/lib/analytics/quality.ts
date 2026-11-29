import { FILE_SPECS, type FileKey } from "../data/csv";
import { METRICS } from "../data/metrics";
import type { Dataset, PerfMetric, WorkforceMetric } from "../data/types";

export interface TableQuality {
  key: FileKey;
  fileName: string;
  title: string;
  grain: string;
  rowCount: number;
  expectedRows: number;
  duplicateIds: number;
  missingCells: number;
  totalMetricCells: number;
  missingPct: number;
  yearsCovered: string;
}

function countDuplicates<T>(rows: readonly T[], getId: (r: T) => number): number {
  const seen = new Set<number>();
  let dupes = 0;
  for (const r of rows) {
    const id = getId(r);
    if (seen.has(id)) dupes++;
    else seen.add(id);
  }
  return dupes;
}

export function computeQuality(dataset: Dataset): TableQuality[] {
  const perfCols = Object.keys(METRICS).filter((k) => METRICS[k as PerfMetric].source === "fact_health_performance.csv") as PerfMetric[];
  const wfCols = Object.keys(METRICS).filter((k) => METRICS[k as WorkforceMetric].source === "workforce.csv") as WorkforceMetric[];

  const dateYears = dataset.dates.map((d) => d.year);
  const dateRange = dateYears.length ? `${Math.min(...dateYears)}–${Math.max(...dateYears)} (${dataset.dates.length} quarters)` : "—";
  const wfYears = [...new Set(dataset.workforce.map((w) => w.survey_year))].sort((a, b) => a - b);
  const wfRange = wfYears.length ? `${wfYears[0]}–${wfYears[wfYears.length - 1]} (${wfYears.length} survey years)` : "—";

  let perfMissing = 0;
  for (const r of dataset.performance) {
    for (const c of perfCols) if (r[c] == null) perfMissing++;
  }
  const perfTotal = dataset.performance.length * perfCols.length;

  let wfMissing = 0;
  for (const r of dataset.workforce) {
    for (const c of wfCols) if (r[c] == null) wfMissing++;
  }
  const wfTotal = dataset.workforce.length * wfCols.length;

  let sysMissing = 0;
  for (const s of dataset.systems) {
    if (s.population_thousands == null) sysMissing++;
    if (s.hospitals_count == null) sysMissing++;
  }
  const sysTotal = dataset.systems.length * 2;

  let countryMissing = 0;
  for (const c of dataset.countries) {
    if (c.population_millions == null) countryMissing++;
  }
  const countryTotal = dataset.countries.length;

  const specOf = (k: FileKey) => FILE_SPECS.find((s) => s.key === k)!;
  const pct = (m: number, t: number) => (t > 0 ? (m / t) * 100 : 0);

  return [
    { ...specOf("country"), rowCount: dataset.countries.length, duplicateIds: countDuplicates(dataset.countries, (r) => r.country_id), missingCells: countryMissing, totalMetricCells: countryTotal, missingPct: pct(countryMissing, countryTotal), yearsCovered: "Static dimension" },
    { ...specOf("date"), rowCount: dataset.dates.length, duplicateIds: countDuplicates(dataset.dates, (r) => r.date_id), missingCells: 0, totalMetricCells: dataset.dates.length, missingPct: 0, yearsCovered: dateRange },
    { ...specOf("health_system"), rowCount: dataset.systems.length, duplicateIds: countDuplicates(dataset.systems, (r) => r.system_id), missingCells: sysMissing, totalMetricCells: sysTotal, missingPct: pct(sysMissing, sysTotal), yearsCovered: "Static dimension" },
    { ...specOf("fact_health_performance"), rowCount: dataset.performance.length, duplicateIds: countDuplicates(dataset.performance, (r) => r.perf_id), missingCells: perfMissing, totalMetricCells: perfTotal, missingPct: pct(perfMissing, perfTotal), yearsCovered: dateRange },
    { ...specOf("workforce"), rowCount: dataset.workforce.length, duplicateIds: countDuplicates(dataset.workforce, (r) => r.workforce_id), missingCells: wfMissing, totalMetricCells: wfTotal, missingPct: pct(wfMissing, wfTotal), yearsCovered: wfRange },
  ];
}

export function exportToCsv(fileName: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const esc = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}