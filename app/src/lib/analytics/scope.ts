// Applies global filters to the active dataset. Geography filters act on country / region
// attributes; time filters act on date.csv. Workforce (annual) is filtered to the survey years
// covered by the selected quarters — it is never expanded to quarters.
import type { Filters } from "../filters";
import { normalisePhase, ord, type PhaseKey } from "../data/phases";
import type { Country, Dataset, DateDim, HealthPerformance, HealthSystem, Workforce } from "../data/types";

export interface Scope {
  dataset: Dataset;
  filters: Filters;
  countryById: Map<number, Country>;
  systemById: Map<number, HealthSystem>;
  dateById: Map<number, DateDim>;
  phaseByDate: Map<number, PhaseKey | null>;
  /** Population weights keyed by system_id. */
  pop: Map<number, number>;
  allDates: DateDim[];
  countries: Country[];
  systems: HealthSystem[];
  dates: DateDim[];
  perf: HealthPerformance[];
  workforce: Workforce[];
  /** Geography-filtered rows over all quarters (used for phase / baseline comparisons). */
  geoPerf: HealthPerformance[];
  geoWorkforce: Workforce[];
  years: number[];
  geographyLabel: string;
  periodLabel: string;
}

export function sortDates(dates: DateDim[]) {
  return [...dates].sort((a, b) => ord(a.year, a.quarter) - ord(b.year, b.quarter));
}

export function buildScope(dataset: Dataset, filters: Filters): Scope {
  const countryById = new Map(dataset.countries.map((c) => [c.country_id, c]));
  const systemById = new Map(dataset.systems.map((s) => [s.system_id, s]));
  const allDates = sortDates(dataset.dates);
  const dateById = new Map(allDates.map((d) => [d.date_id, d]));
  const phaseByDate = new Map(allDates.map((d) => [d.date_id, normalisePhase(d.pandemic_phase, d.year, d.quarter)]));
  const pop = new Map(dataset.systems.map((s) => [s.system_id, s.population_thousands ?? 0]));

  const countries = dataset.countries.filter(
    (c) =>
      (filters.country == null || c.country_id === filters.country) &&
      (!filters.who || c.who_region === filters.who) &&
      (!filters.income || c.income_group === filters.income) &&
      (!filters.model || c.healthcare_model === filters.model),
  );
  const countryIds = new Set(countries.map((c) => c.country_id));
  const systems = dataset.systems.filter(
    (s) => countryIds.has(s.country_id) && (filters.system == null || s.system_id === filters.system) && (!filters.area || s.area_type === filters.area),
  );
  const systemIds = new Set(systems.map((s) => s.system_id));

  const fromD = filters.from != null ? dateById.get(filters.from) : undefined;
  const toD = filters.to != null ? dateById.get(filters.to) : undefined;
  const lo = fromD ? ord(fromD.year, fromD.quarter) : -Infinity;
  const hi = toD ? ord(toD.year, toD.quarter) : Infinity;
  const dates = allDates.filter((d) => {
    const o = ord(d.year, d.quarter);
    return o >= Math.min(lo, hi) && o <= Math.max(lo, hi) && (!filters.phase || phaseByDate.get(d.date_id) === filters.phase);
  });
  const dateIds = new Set(dates.map((d) => d.date_id));
  const years = [...new Set(dates.map((d) => d.year))].sort((a, b) => a - b);
  const yearSet = new Set(years);

  const geoPerf = dataset.performance.filter((p) => systemIds.has(p.system_id));
  const geoWorkforce = dataset.workforce.filter((w) => systemIds.has(w.system_id));
  const perf = geoPerf.filter((p) => dateIds.has(p.date_id));
  const workforce = geoWorkforce.filter((w) => yearSet.has(w.survey_year));

  const geoParts: string[] = [];
  if (filters.system != null) geoParts.push(systemById.get(filters.system)?.system_name ?? "Selected region");
  else if (filters.country != null) geoParts.push(countryById.get(filters.country)?.country_name ?? "Selected country");
  else geoParts.push(filters.who ?? "All countries");
  if (filters.income) geoParts.push(filters.income);
  if (filters.model) geoParts.push(filters.model);
  if (filters.area) geoParts.push(`${filters.area} areas`);
  const first = dates[0];
  const last = dates[dates.length - 1];
  const periodLabel = first && last ? `${first.year_quarter} – ${last.year_quarter}${filters.phase ? ` · ${filters.phase}` : ""}` : "No quarters selected";

  return { dataset, filters, countryById, systemById, dateById, phaseByDate, pop, allDates, countries, systems, dates, perf, workforce, geoPerf, geoWorkforce, years, geographyLabel: geoParts.join(" · "), periodLabel };
}
