// ILLUSTRATIVE PREVIEW FIXTURE — fictional countries and regions, deterministic seeded values.
// Not real health-system statistics. Replaced by the five CSV files once they are loaded.
import { ord, phaseFor } from "./phases";
import type { Country, Dataset, DateDim, HealthPerformance, HealthSystem, Workforce } from "./types";

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type CountrySeed = [string, string, string, string, string, boolean, boolean, number];
const COUNTRY_SEEDS: CountrySeed[] = [
  ["ALD", "Aldoria", "Europe", "High income", "Beveridge (tax-funded)", true, true, 12.4],
  ["BRV", "Brevania", "Europe", "High income", "Bismarck (social insurance)", true, true, 8.1],
  ["CAS", "Castellane", "Americas", "Upper-middle income", "Mixed public-private", false, false, 22.6],
  ["DUN", "Dunmore", "Americas", "High income", "Private insurance", true, false, 31.0],
  ["ESK", "Eskaria", "Western Pacific", "High income", "National health insurance", true, false, 15.3],
  ["FEN", "Fenwick", "Africa", "Lower-middle income", "Out-of-pocket dominant", false, false, 18.9],
  ["GAL", "Galvaro", "South-East Asia", "Lower-middle income", "Mixed public-private", false, false, 40.2],
  ["HEL", "Helmsby", "Eastern Mediterranean", "Upper-middle income", "National health insurance", false, false, 9.7],
];

const REGION_SEEDS: [string, string][] = [
  ["Capital Metro", "Metropolitan"],
  ["Northern", "Urban"],
  ["Central Valley", "Mixed"],
  ["Western Uplands", "Rural"],
  ["Coastal", "Mixed"],
];

const SPEND_BASE: Record<string, number> = { "High income": 5200, "Upper-middle income": 1100, "Lower-middle income": 260 };

let cache: Dataset | null = null;

export function getFixture(): Dataset {
  if (cache) return cache;
  const r = rng(20241128);
  const between = (lo: number, hi: number) => lo + (hi - lo) * r();
  const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

  const dates: DateDim[] = [];
  for (let year = 2018; year <= 2024; year++) {
    for (let q = 1; q <= 4; q++) {
      const m = (q - 1) * 3 + 1;
      const start = `${year}-${String(m).padStart(2, "0")}-01`;
      const endMonth = m + 2;
      const endDay = [31, 30, 30, 31][q - 1] ?? 31;
      const phase = phaseFor(year, q) ?? "Post-Pandemic";
      dates.push({
        date_id: dates.length + 1,
        quarter_start_date: start,
        quarter_end_date: `${year}-${String(endMonth).padStart(2, "0")}-${endDay}`,
        year,
        quarter: q,
        year_quarter: `${year} Q${q}`,
        uk_fiscal_year: q === 1 ? `${year - 1}/${String(year).slice(2)}` : `${year}/${String(year + 1).slice(2)}`,
        pandemic_phase: phase,
        is_acute_pandemic: phase === "Acute Pandemic",
      });
    }
  }

  const countries: Country[] = COUNTRY_SEEDS.map((c, i) => ({
    country_id: i + 1,
    iso3: c[0],
    country_name: c[1],
    who_region: c[2],
    income_group: c[3],
    healthcare_model: c[4],
    is_oecd_member: c[5],
    is_eu_member: c[6],
    population_millions: c[7],
  }));

  const systems: HealthSystem[] = [];
  const performance: HealthPerformance[] = [];
  const workforce: Workforce[] = [];

  for (const c of countries) {
    const base = {
      beds: between(1.6, 5.8),
      icu: between(66, 78),
      ed: between(72, 90),
      wait: between(8, 16),
      alos: between(4.2, 7.8),
      readm: between(8, 13),
      mort: between(7, 11),
      cvd: between(5, 10),
      diab: between(5, 11),
      cancer: between(250, 480),
      resp: between(3, 7),
      spend: (SPEND_BASE[c.income_group] ?? 1000) * between(0.8, 1.25),
      doctors: c.income_group === "High income" ? between(2.6, 4.2) : between(0.4, 1.8),
      nurses: c.income_group === "High income" ? between(7, 12) : between(1.2, 4.5),
      vacancy: between(5, 10),
      burnout: between(42, 55),
      intl: between(3, 22),
      shock: between(0.7, 1.3),
    };
    REGION_SEEDS.forEach(([name, area], ri) => {
      const system_id = systems.length + 1;
      const rural = area === "Rural" ? 1 : 0;
      const metro = area === "Metropolitan" ? 1 : 0;
      const pop = round((c.population_millions ?? 10) * 1000 * [0.32, 0.22, 0.18, 0.12, 0.16][ri]! * between(0.9, 1.1), 0);
      systems.push({
        system_id,
        country_id: c.country_id,
        system_code: `${c.iso3}-R${String(ri + 1).padStart(2, "0")}`,
        system_name: `${name} Health Region`,
        area_type: area,
        population_thousands: pop,
        hospitals_count: Math.max(2, Math.round(pop / between(180, 320))),
      });
      const off = { icu: between(-4, 4) + metro * 4, wait: between(-2, 3) + rural * 3, ed: between(-4, 3) - metro * 2, beds: between(-0.4, 0.4) - rural * 0.5 };

      for (const d of dates) {
        const o = ord(d.year, d.quarter);
        const acute = d.pandemic_phase === "Acute Pandemic";
        const s = acute ? (o <= ord(2020, 4) ? 1 : 0.7) : d.pandemic_phase === "Recovery" ? 0.45 : d.pandemic_phase === "Post-Pandemic" ? Math.max(0.1, 0.3 - (o - ord(2023, 1)) * 0.025) : 0;
        const waitLag = d.pandemic_phase === "Recovery" ? 1 : d.pandemic_phase === "Post-Pandemic" ? Math.max(0.35, 0.8 - (o - ord(2023, 1)) * 0.06) : s;
        const yrs = d.year - 2018 + (d.quarter - 1) / 4;
        const noise = () => between(-1, 1);
        const sh = base.shock * s;
        const missing = r() < 0.012;
        performance.push({
          perf_id: performance.length + 1,
          system_id,
          country_id: c.country_id,
          date_id: d.date_id,
          beds_per_1000: round(Math.max(0.8, base.beds + off.beds + noise() * 0.08 - yrs * 0.02), 2),
          icu_occupancy_pct: round(Math.min(99, base.icu + off.icu + sh * 16 + noise() * 1.5)),
          ed_4hr_pct: round(Math.max(45, base.ed + off.ed - sh * 9 - waitLag * 3 + noise() * 1.5)),
          elective_wait_weeks: round(Math.max(3, base.wait + off.wait + base.shock * waitLag * 9 + noise() * 0.8)),
          excess_mortality_per_100k: round(Math.max(-5, 4 + sh * 85 + noise() * 3)),
          mortality_per_1000: round(base.mort + sh * 1.4 + rural * 0.4 + noise() * 0.15, 2),
          readmission_30d_pct: missing ? null : round(base.readm + sh * 1.5 + noise() * 0.5),
          avg_length_of_stay_days: round(base.alos + sh * 0.8 - metro * 0.3 + noise() * 0.15),
          cardiovascular_prevalence_pct: round(base.cvd + yrs * 0.05 + rural * 0.6 + noise() * 0.1),
          diabetes_prevalence_pct: round(base.diab + yrs * 0.12 + noise() * 0.1),
          cancer_incidence_per_100k: round(base.cancer - (acute ? 30 : 0) + yrs * 2 + noise() * 6, 0),
          respiratory_illness_pct: round(base.resp + sh * 3.5 + (d.quarter === 1 ? 0.8 : 0) + noise() * 0.2),
          health_spend_per_capita_usd: round(base.spend * (1 + yrs * 0.035) * (1 + sh * 0.08) * (1 + noise() * 0.015), 0),
        });
      }

      for (let year = 2018; year <= 2024; year++) {
        const q4 = dates.find((d) => d.year === year && d.quarter === 4);
        const p = phaseFor(year, 4);
        const press = p === "Acute Pandemic" ? 1 : p === "Recovery" ? 0.8 : p === "Post-Pandemic" ? Math.max(0.3, 0.6 - (year - 2023) * 0.2) : 0;
        workforce.push({
          workforce_id: workforce.length + 1,
          system_id,
          country_id: c.country_id,
          date_id: q4?.date_id ?? 0,
          survey_year: year,
          doctors_per_1000: round(base.doctors * (1 - rural * 0.25 + metro * 0.15) + (year - 2018) * 0.03, 2),
          nurses_per_1000: round(base.nurses * (1 - rural * 0.2) + (year - 2018) * 0.05, 2),
          vacancy_rate_pct: round(base.vacancy + rural * 2.5 + press * 4 * base.shock + between(-0.6, 0.6)),
          burnout_index: round(base.burnout + press * 12 * base.shock + metro * 2 + between(-1.5, 1.5)),
          international_recruit_pct: round(Math.max(0, base.intl + (year - 2018) * 0.6 + between(-1, 1))),
        });
      }
    });
  }

  cache = { countries, dates, systems, performance, workforce };
  return cache;
}
