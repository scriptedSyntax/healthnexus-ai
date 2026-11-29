import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CartesianGrid, Line, LineChart, Tooltip as ReTooltip, XAxis, YAxis } from "recharts";
import { ChartBox, CHART_AXIS_TICK, CHART_COLORS, CHART_TOOLTIP_STYLE, ChartCard } from "@/components/app/ChartCard";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EmptyState } from "@/components/app/EmptyState";
import { FilterBar } from "@/components/app/FilterBar";
import { InsightCard } from "@/components/app/InsightCard";
import { KpiCard } from "@/components/app/KpiCard";
import { PageHeader } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateRuleBasedInsight } from "@/lib/ai/insights";
import { annualWorkforce, overviewKpis, phaseSummary, pressureScore, quarterlySeries, regionRows, screen, type RegionRow } from "@/lib/analytics/aggregate";
import { METRICS, OVERVIEW_TREND_METRICS, formatNumber, formatValue } from "@/lib/data/metrics";
import type { PerfMetric } from "@/lib/data/types";
import { useFilters, useScope } from "@/lib/use-filters";
import { useDataState } from "@/lib/data/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — HealthNexus AI" },
      { name: "description", content: "Executive healthcare systems overview dashboard in HealthNexus AI." },
      { property: "og:title", content: "Overview — HealthNexus AI" },
      { property: "og:description", content: "Executive healthcare systems overview dashboard in HealthNexus AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const scope = useScope();
  const { reset } = useFilters();
  const { source, loading } = useDataState();
  const [trendMetric, setTrendMetric] = useState<PerfMetric>("icu_occupancy_pct");

  const kpis = useMemo(() => overviewKpis(scope), [scope]);
  const series = useMemo(() => quarterlySeries(scope, trendMetric), [scope, trendMetric]);
  const phases = useMemo(() => phaseSummary(scope, trendMetric), [scope, trendMetric]);
  const regions = useMemo(() => regionRows(scope), [scope]);

  const reviewRows = useMemo(
    () =>
      regions
        .map((r) => ({ row: r, screening: screen(r.perf), score: pressureScore(r.perf) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 8),
    [regions],
  );

  const wfLatestYear = scope.workforce.reduce((m, w) => Math.max(m, w.survey_year), -Infinity);
  const wfSnapshot = useMemo(() => {
    const latestVal = (k: "doctors_per_1000" | "nurses_per_1000" | "vacancy_rate_pct" | "burnout_index" | "international_recruit_pct") => {
      const pts = annualWorkforce(scope, k);
      return pts[pts.length - 1]?.value ?? null;
    };
    return {
      year: Number.isFinite(wfLatestYear) ? wfLatestYear : null,
      doctors: latestVal("doctors_per_1000"),
      nurses: latestVal("nurses_per_1000"),
      vacancy: latestVal("vacancy_rate_pct"),
      burnout: latestVal("burnout_index"),
      intl: latestVal("international_recruit_pct"),
    };
  }, [scope, wfLatestYear]);

  const insights = useMemo(
    () => [
      generateRuleBasedInsight(scope, "Which regions show the highest capacity pressure?", 1),
      generateRuleBasedInsight(scope, `How do vacancy rates relate to elective waits in ${wfSnapshot.year ?? 2024}?`, 2),
      generateRuleBasedInsight(scope, "How did elective waits change before and after the pandemic?", 3),
    ],
    [scope, wfSnapshot.year],
  );

  const reviewColumns: Column<{ row: RegionRow; screening: ReturnType<typeof screen>; score: number }>[] = [
    { key: "region", header: "Region", sortValue: (x) => x.row.system_name, render: (x) => (<div><div className="font-medium text-foreground">{x.row.system_name}</div><div className="text-[11px] text-muted-foreground">{x.row.country_name} · {x.row.area_type}</div></div>) },
    { key: "icu", header: "ICU %", align: "right", sortValue: (x) => x.row.perf.icu_occupancy_pct, render: (x) => formatValue(x.row.perf.icu_occupancy_pct, "icu_occupancy_pct") },
    { key: "ed", header: "ED 4-hr %", align: "right", sortValue: (x) => x.row.perf.ed_4hr_pct, render: (x) => formatValue(x.row.perf.ed_4hr_pct, "ed_4hr_pct") },
    { key: "wait", header: "Elective wait", align: "right", sortValue: (x) => x.row.perf.elective_wait_weeks, render: (x) => formatValue(x.row.perf.elective_wait_weeks, "elective_wait_weeks") },
    { key: "status", header: "Screening status", sortValue: (x) => x.score, render: (x) => <StatusBadge level={x.screening.level} /> },
  ];

  const def = METRICS[trendMetric];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview Dashboard"
        subtitle={`${scope.geographyLabel} · ${scope.periodLabel} · Population-weighted using supplied regional populations`}
      />
      <p className="-mt-4 text-xs text-muted-foreground">
        Track health-system performance, capacity, workforce, and recovery for the selected scope.
      </p>
      <FilterBar fields={["country", "who", "income", "model", "area", "from", "to", "phase"]} />

      {scope.perf.length === 0 ? (
        <EmptyState
          title={loading ? "Loading saved data" : source === "empty" ? "No dataset uploaded" : "No matching records"}
          description={loading ? "Checking persistent storage for your uploaded CSV files." : source === "empty" ? "Upload the five CSV files on the Data & Methodology page to populate this dashboard." : "The current filter combination returned no regions or quarters."}
          {...(source === "uploaded" ? { onReset: () => { void reset(); } } : {})}
          showUploadLink={!loading && source === "empty"}
        />
      ) : (
        <>
          <section aria-label="Key indicators" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {kpis.map((k) => (
              <KpiCard key={k.key} label={k.label} metric={k.metric} value={k.value} change={k.change} changeLabel={k.changeLabel} context={k.context} grain={k.grain} />
            ))}
          </section>

          <ChartCard
            title={`Quarterly trend — ${def.label}`}
            subtitle={`${scope.geographyLabel} · ${scope.periodLabel}`}
            metric={trendMetric}
            action={
              <Select value={trendMetric} onValueChange={(v) => setTrendMetric(v as PerfMetric)}>
                <SelectTrigger className="h-8 w-[200px] text-xs" aria-label="Select trend metric">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OVERVIEW_TREND_METRICS.map((m) => (
                    <SelectItem key={m} value={m}>{METRICS[m].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
            sourceNote="Population-weighted using supplied regional populations"
          >
            <ChartBox height={270}>
              <LineChart data={series} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" tick={CHART_AXIS_TICK} tickLine={false} axisLine={{ stroke: "var(--border)" }} minTickGap={24} />
                <YAxis tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} width={52} />
                <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v: number) => [formatValue(v, trendMetric), def.label]} />
                <Line type="monotone" dataKey="value" stroke={CHART_COLORS[0]} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
              </LineChart>
            </ChartBox>
          </ChartCard>

          <section aria-label="Pandemic phase comparison">
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Pandemic phase comparison — {def.label}</h2>
              <Link to="/resilience" search={(prev) => prev} className="text-xs font-medium text-primary hover:underline">
                Open Resilience & Recovery
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {phases.map((p) => {
                const delta = p.deltaVsBaseline;
                const sign = delta != null && delta > 0 ? "+" : "";
                return (
                  <div key={p.phase} className="rounded-lg border bg-card p-3.5">
                    <div className="text-xs font-medium text-foreground">{p.phase}</div>
                    <div className="text-[11px] text-muted-foreground">{p.range}</div>
                    <div className="mt-2 text-xl font-semibold text-foreground tabular">{formatValue(p.value, trendMetric)}</div>
                    <div className="mt-1 text-[11px] text-muted-foreground tabular">
                      {p.phase === "Pre-Pandemic" ? "Baseline phase" : delta != null ? `${sign}${formatNumber(delta, def.decimals)} ${def.shortUnit} vs baseline` : "—"}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <ChartCard
              title="Regions to review"
              subtitle="Ranked by screening thresholds (ICU ≥ 85%, wait ≥ 18 wks, ED < 75%) — triage only, not clinical standards"
              action={<Link to="/capacity" search={(prev) => prev} className="text-xs font-medium text-primary hover:underline">Adjust thresholds</Link>}
              sourceNote="Period mean per region"
              className="lg:col-span-2"
            >
              <DataTable rows={reviewRows} columns={reviewColumns} getRowKey={(x) => x.row.system_id} pageSize={8} />
            </ChartCard>

            <ChartCard
              title="Workforce snapshot"
              subtitle={wfSnapshot.year ? `Annual workforce survey · Survey year ${wfSnapshot.year}` : "No annual survey in selected period"}
              action={<Link to="/workforce" search={(prev) => prev} className="text-xs font-medium text-primary hover:underline">Full workforce</Link>}
              sourceNote="Annual workforce survey · Never duplicated onto quarters"
            >
              <dl className="divide-y text-xs">
                {[
                  { label: "Vacancy rate", val: formatValue(wfSnapshot.vacancy, "vacancy_rate_pct") },
                  { label: "Burnout index", val: formatValue(wfSnapshot.burnout, "burnout_index") },
                  { label: "Doctors per 1,000", val: formatValue(wfSnapshot.doctors, "doctors_per_1000") },
                  { label: "Nurses per 1,000", val: formatValue(wfSnapshot.nurses, "nurses_per_1000") },
                  { label: "International recruits", val: formatValue(wfSnapshot.intl, "international_recruit_pct") },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between py-2.5">
                    <dt className="text-muted-foreground">{item.label}</dt>
                    <dd className="font-semibold text-foreground tabular">{item.val}</dd>
                  </div>
                ))}
              </dl>
            </ChartCard>
          </div>

          <section aria-label="Automated insights">
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Key observations</h2>
              <Link to="/ai-insights" search={(prev) => prev} className="text-xs font-medium text-primary hover:underline">
                Ask a question in AI Insights
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {insights.map((ins) => (
                <InsightCard key={ins.id} insight={ins} compact />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
