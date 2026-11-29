// AI insight service abstraction.
// The analytics layer computes every number first; only relevant aggregates and metric
// definitions are sent to the hosted model through a secure server-side function.
import {
  CAPACITY_METRICS,
  METRICS,
  OUTCOME_METRICS,
  OVERVIEW_TREND_METRICS,
  WORKFORCE_METRICS,
  formatValue,
  type MetricKey,
} from "../data/metrics";
import { PHASES } from "../data/phases";
import { alignWorkforceToYear, annualWorkforce, mean, overviewKpis, phaseSummary, pressureScore, regionRows } from "../analytics/aggregate";
import type { Scope } from "../analytics/scope";

export interface SupportingMetric {
  label: string;
  value: string;
  field: string;
}

export interface InsightChart {
  field: MetricKey;
  title: string;
  subtitle: string;
  data: Array<{ label: string; detail: string; value: number }>;
}

export interface InsightResult {
  id: string;
  question: string;
  mode: "rules" | "llm";
  summary: string;
  observations: string[];
  geography: string;
  period: string;
  charts?: InsightChart[];
  supporting_metrics: SupportingMetric[];
  source_fields: string[];
  caveats: string[];
  recommended_questions: string[];
  link: { to: "/" | "/analytics" | "/capacity" | "/workforce" | "/resilience" | "/outcomes" | "/finance"; label: string };
  generatedAt: string;
}

/** Compact evidence sent to a hosted model. It contains aggregates, never source rows. */
export interface LlmEvidence {
  id: string;
  field: string;
  label: string;
  unit: string;
  value: number | null;
  geography: string;
  period: string;
  grain: string;
  source: string;
}

export interface LlmPayload {
  question: string;
  geography: string;
  period: string;
  metrics: LlmEvidence[];
  dictionary: Array<{ field: string; description: string; note?: string }>;
}

function metricKeysForQuestion(question: string): MetricKey[] {
  const q = question.toLowerCase();
  const selected = new Set<MetricKey>();
  const add = (keys: readonly MetricKey[]) => keys.forEach((key) => selected.add(key));

  if (/capacity\s+pressure|pressure\s+on\s+(?:the\s+)?system/.test(q)) {
    add(["icu_occupancy_pct", "elective_wait_weeks", "ed_4hr_pct"]);
  } else if (/\bcapacity\b/.test(q)) {
    add(CAPACITY_METRICS);
  }

  if (/\bworkforce\b|\bstaff(?:ing)?\b/.test(q)) {
    add(WORKFORCE_METRICS);
  }
  if (/\bhealth\s+outcomes?\b|\bdiseases?\b/.test(q)) {
    add(OUTCOME_METRICS);
  }
  if (/vacanc/.test(q)) add(["vacancy_rate_pct"]);
  if (/burnout/.test(q)) add(["burnout_index"]);
  if (/\bdoctors?\b|physicians?/.test(q)) add(["doctors_per_1000"]);
  if (/\bnurses?\b/.test(q)) add(["nurses_per_1000"]);
  if (/international recruits?|overseas hires?/.test(q)) add(["international_recruit_pct"]);
  if (/\bspend(?:ing)?\b|\bfinanc(?:e|ial)\b|\bcosts?\b|\bbudget\b|expenditure/.test(q)) {
    add(["health_spend_per_capita_usd"]);
  }
  if (/\bicu\b|intensive care|critical care|occupancy/.test(q)) add(["icu_occupancy_pct"]);
  if (/\bed\b|emergency department|four[- ]hour/.test(q)) add(["ed_4hr_pct"]);
  if (/elective|wait(?:s|ing)?|waiting time/.test(q)) add(["elective_wait_weeks"]);
  if (/\bbeds?\b/.test(q)) add(["beds_per_1000"]);
  if (/readmission/.test(q)) add(["readmission_30d_pct"]);
  if (/length of stay/.test(q)) add(["avg_length_of_stay_days"]);
  if (/excess mortality/.test(q)) add(["excess_mortality_per_100k"]);
  if (!/excess mortality/.test(q) && /mortality rate|\bmortality\b|\bdeaths?\b/.test(q)) {
    add(["excess_mortality_per_100k", "mortality_per_1000"]);
  }
  if (/cardiovascular|heart disease/.test(q)) add(["cardiovascular_prevalence_pct"]);
  if (/diabetes/.test(q)) add(["diabetes_prevalence_pct"]);
  if (/cancer/.test(q)) add(["cancer_incidence_per_100k"]);
  if (/respiratory/.test(q)) add(["respiratory_illness_pct"]);
  const asksBroadTrend = /pandemic|recovery|resilien|pre[- ]pandemic|baseline|over time|trend|before|after/.test(q);
  if (asksBroadTrend && selected.size === 0) {
    add(OVERVIEW_TREND_METRICS);
    add(["excess_mortality_per_100k", "mortality_per_1000"]);
  }

  return selected.size ? [...selected] : OVERVIEW_TREND_METRICS;
}

export function buildLlmPayload(scope: Scope, question: string): LlmPayload {
  const selectedKeys = metricKeysForQuestion(question);
  const selectedSet = new Set<MetricKey>(selectedKeys);
  const kpis = overviewKpis(scope).filter((kpi) => selectedSet.has(kpi.metric));
  const evidence: LlmEvidence[] = [];

  for (const kpi of kpis) {
    const definition = METRICS[kpi.metric];
    evidence.push({
      id: `kpi.${kpi.key}.current`,
      field: kpi.metric,
      label: kpi.label,
      unit: definition.unit,
      value: kpi.value,
      geography: scope.geographyLabel,
      period: kpi.context,
      grain: kpi.grain,
      source: definition.source,
    });
    if (kpi.change != null) {
      evidence.push({
        id: `kpi.${kpi.key}.change`,
        field: kpi.metric,
        label: `${kpi.label} change (${kpi.changeLabel})`,
        unit: definition.unit,
        value: kpi.change,
        geography: scope.geographyLabel,
        period: kpi.context,
        grain: kpi.grain,
        source: definition.source,
      });
    }
  }

  const regions = regionRows(scope);
  for (const key of selectedKeys) {
    const definition = METRICS[key];
    const values = regions
      .map((region) => ({
        region,
        value: definition.source === "workforce.csv"
          ? region.workforce[key as keyof typeof region.workforce]
          : region.perf[key as keyof typeof region.perf],
      }))
      .filter((entry): entry is typeof entry & { value: number } => entry.value != null && Number.isFinite(entry.value));
    const sorted = [...values].sort((a, b) => a.value - b.value || a.region.system_id - b.region.system_id);
    const lowest = sorted.slice(0, 3).map((entry, index) => ({ ...entry, rank: `lowest.${index + 1}` }));
    const lowestIds = new Set(lowest.map((entry) => entry.region.system_id));
    const highest = sorted.slice(-3).reverse()
      .filter((entry) => !lowestIds.has(entry.region.system_id))
      .map((entry, index) => ({ ...entry, rank: `highest.${index + 1}` }));
    const selected = [...lowest, ...highest];

    for (const entry of selected) {
      const period = definition.grain === "Annual"
        ? `Survey year ${entry.region.workforceYear ?? "unavailable"}`
        : scope.periodLabel;
      evidence.push({
        id: `region.${key}.${entry.rank}.${entry.region.system_id}`,
        field: key,
        label: `${definition.label} — ${entry.rank.split(".")[0]} region`,
        unit: definition.unit,
        value: entry.value,
        geography: `${entry.region.system_name}, ${entry.region.country_name} (${entry.region.area_type})`,
        period,
        grain: definition.grain,
        source: definition.source,
      });
    }
  }

  return {
    question,
    geography: scope.geographyLabel,
    period: scope.periodLabel,
    metrics: evidence,
    dictionary: selectedKeys.map((key) => {
      const { description, note } = METRICS[key];
      return { field: key, description, ...(note ? { note } : {}) };
    }),
  };
}

const BASE_CAVEATS = ["Values are calculated from the loaded records and are not independently verified.", "Associations shown here do not establish cause and effect."];

const sm = (key: MetricKey, v: number | null, label?: string): SupportingMetric => ({ label: label ?? METRICS[key].label, value: formatValue(v, key), field: `${METRICS[key].source.replace(".csv", "")}.${key}` });

export function generateRuleBasedInsight(scope: Scope, question: string, seq = Date.now()): InsightResult {
  const q = question.toLowerCase();
  const base = { id: `ins-${seq}`, question, mode: "rules" as const, geography: scope.geographyLabel, period: scope.periodLabel, generatedAt: new Date(seq).toISOString() };
  const regions = regionRows(scope);

  if (regions.length === 0 || scope.perf.length === 0) {
    return { ...base, summary: "No rows match the current filters, so there is nothing to explain.", observations: [], supporting_metrics: [], source_fields: [], caveats: ["Widen the filters to include at least one region and quarter."], recommended_questions: [], link: { to: "/", label: "Back to overview" } };
  }

  if (q.includes("vacanc")) {
    const yearMatch = q.match(/20\d\d/);
    const year = yearMatch ? Number(yearMatch[0]) : (scope.years[scope.years.length - 1] ?? 2022);
    const pairs = alignWorkforceToYear(scope, "vacancy_rate_pct", "elective_wait_weeks", year);
    const vac = mean(pairs.map((p) => p.x));
    const sorted = [...pairs].sort((a, b) => a.x - b.x);
    const third = Math.max(1, Math.floor(sorted.length / 3));
    const lowWait = mean(sorted.slice(0, third).map((p) => p.y));
    const highWait = mean(sorted.slice(-third).map((p) => p.y));
    return {
      ...base,
      period: `Survey year ${year} (annual) aligned to ${year} quarterly average`,
      summary: pairs.length ? `In ${year}, regions in the highest third for vacancy rates averaged ${formatValue(highWait, "elective_wait_weeks")} elective waits, compared with ${formatValue(lowWait, "elective_wait_weeks")} in the lowest third.` : `No workforce survey rows are available for ${year} in the current selection.`,
      observations: pairs.length ? [`${pairs.length} regions have both a ${year} workforce survey and ${year} performance quarters.`, `Mean vacancy rate across those regions: ${formatValue(vac, "vacancy_rate_pct")}.`, highWait != null && lowWait != null ? `The difference in average waits between the high- and low-vacancy groups is ${formatValue(highWait - lowWait, "elective_wait_weeks")}.` : "Group comparison not available."] : [],
      supporting_metrics: [sm("vacancy_rate_pct", vac, `Mean vacancy rate (${year})`), sm("elective_wait_weeks", highWait, "Wait — high-vacancy third"), sm("elective_wait_weeks", lowWait, "Wait — low-vacancy third")],
      source_fields: ["workforce.vacancy_rate_pct", "workforce.survey_year", "fact_health_performance.elective_wait_weeks", "date.year"],
      caveats: [...BASE_CAVEATS, "Workforce is an annual survey; waits are averaged to the same calendar year, not matched quarter by quarter."],
      recommended_questions: ["Does the pattern hold for ED 4-hour performance?", "Is the gap larger in rural areas?"],
      link: { to: "/workforce", label: "Open Workforce Intelligence" },
    };
  }

  if (q.includes("before") || q.includes("pandemic") || q.includes("phase")) {
    const phases = phaseSummary(scope, "elective_wait_weeks");
    const pre = phases.find((p) => p.phase === "Pre-Pandemic");
    const acute = phases.find((p) => p.phase === "Acute Pandemic");
    const post = phases.find((p) => p.phase === "Post-Pandemic");
    return {
      ...base,
      period: "All documented phases, 2018 Q1 – 2024 Q4",
      summary: `Average elective waits moved from ${formatValue(pre?.value, "elective_wait_weeks")} pre-pandemic to ${formatValue(acute?.value, "elective_wait_weeks")} in the acute phase and ${formatValue(post?.value, "elective_wait_weeks")} post-pandemic.`,
      observations: phases.map((p) => `${p.phase} (${p.range}): ${formatValue(p.value, "elective_wait_weeks")}${p.deltaVsBaseline != null && p.phase !== "Pre-Pandemic" ? `, ${p.deltaVsBaseline >= 0 ? "+" : ""}${p.deltaVsBaseline.toFixed(1)} wks vs baseline` : ""}.`),
      supporting_metrics: phases.map((p) => sm("elective_wait_weeks", p.value, p.phase)),
      source_fields: ["fact_health_performance.elective_wait_weeks", "date.pandemic_phase", "health_system.population_thousands"],
      caveats: [...BASE_CAVEATS, "Phase averages are population-weighted with supplied regional populations."],
      recommended_questions: ["Which regions have not returned to their pre-pandemic waits?", "How did ED 4-hour performance change by phase?"],
      link: { to: "/resilience", label: "Open Resilience & Recovery" },
    };
  }

  if (q.includes("investigate") || q.includes("planner") || q.includes("first")) {
    const keys = ["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks", "readmission_30d_pct", "avg_length_of_stay_days"] as const;
    const changes = keys.map((k) => {
      const ph = phaseSummary(scope, k);
      const pre = ph[0]?.value ?? null;
      const post = ph[3]?.value ?? null;
      const rel = pre && post != null ? (post - pre) / pre : null;
      const adverse = rel == null ? 0 : METRICS[k].direction === "higher-better" ? -rel : rel;
      return { k, pre, post, rel, adverse };
    }).sort((a, b) => b.adverse - a.adverse);
    const top = changes.slice(0, 3);
    return {
      ...base,
      period: `${PHASES[0]!.range} baseline vs ${PHASES[3]!.range}`,
      summary: `Relative to the pre-pandemic baseline, ${top.map((t) => METRICS[t.k].label.toLowerCase()).join(", ")} show the largest adverse movement in the selection.`,
      observations: top.map((t) => `${METRICS[t.k].label}: ${formatValue(t.pre, t.k)} → ${formatValue(t.post, t.k)} (${t.rel != null ? `${(t.rel * 100).toFixed(1)}%` : "n/a"}).`),
      supporting_metrics: top.flatMap((t) => [sm(t.k, t.post, `${METRICS[t.k].label} (post)`)]),
      source_fields: top.map((t) => `fact_health_performance.${t.k}`).concat("date.pandemic_phase"),
      caveats: [...BASE_CAVEATS, "Ranking reflects size of change only; it is a prompt for review, not a priority recommendation."],
      recommended_questions: ["Which regions drive the change in the top indicator?", "Is the change concentrated in one area type?"],
      link: { to: "/capacity", label: "Open Capacity & Service Delivery" },
    };
  }

  // Default and "capacity pressure"
  const ranked = [...regions].sort((a, b) => pressureScore(b.perf) - pressureScore(a.perf)).slice(0, 3);
  return {
    ...base,
    summary: `${ranked.map((r) => r.system_name).join(", ")} show the highest combined capacity pressure across ICU occupancy, elective waits and ED 4-hour performance in the selected period.`,
    observations: ranked.map((r) => `${r.system_name} (${r.country_name}, ${r.area_type}): ICU ${formatValue(r.perf.icu_occupancy_pct, "icu_occupancy_pct")}, wait ${formatValue(r.perf.elective_wait_weeks, "elective_wait_weeks")}, ED ${formatValue(r.perf.ed_4hr_pct, "ed_4hr_pct")}.`),
    supporting_metrics: ranked.flatMap((r) => [sm("icu_occupancy_pct", r.perf.icu_occupancy_pct, `${r.system_name} — ICU`)]),
    source_fields: ["fact_health_performance.icu_occupancy_pct", "fact_health_performance.elective_wait_weeks", "fact_health_performance.ed_4hr_pct"],
    caveats: [...BASE_CAVEATS, "Pressure ranking uses screening thresholds, not clinical standards."],
    recommended_questions: ["How has ICU occupancy in these regions changed since 2018?", "Do these regions also report higher vacancy rates?"],
    link: { to: "/capacity", label: "Open Capacity & Service Delivery" },
  };
}

export function insightToText(r: InsightResult): string {
  return [
    `HealthNexus AI — ${r.mode === "rules" ? "Rule-based insight" : "AI insight"}`,
    `Question: ${r.question}`,
    `Geography: ${r.geography}`,
    `Period: ${r.period}`,
    "",
    r.summary,
    "",
    ...r.observations.map((o) => `• ${o}`),
    "",
    "Supporting metrics:",
    ...r.supporting_metrics.map((m) => `• ${m.label}: ${m.value} (${m.field})`),
    "",
    "Caveats:",
    ...r.caveats.map((c) => `• ${c}`),
  ].join("\n");
}

export { annualWorkforce };
