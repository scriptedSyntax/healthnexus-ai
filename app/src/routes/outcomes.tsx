import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip as ReTooltip, XAxis, YAxis } from "recharts";
import { ChartBox, CHART_AXIS_TICK, CHART_COLORS, CHART_TOOLTIP_STYLE, ChartCard } from "@/components/app/ChartCard";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EmptyState } from "@/components/app/EmptyState";
import { FilterBar } from "@/components/app/FilterBar";
import { KpiCard } from "@/components/app/KpiCard";
import { PageHeader } from "@/components/app/PageHeader";
import { LabelKey } from "@/components/app/LabelKey";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { countryRows, quarterlySeries, regionRows, wmean, type RegionRow } from "@/lib/analytics/aggregate";
import { METRICS, OUTCOME_METRICS, formatValue } from "@/lib/data/metrics";
import type { PerfMetric } from "@/lib/data/types";
import { useFilters, useScope } from "@/lib/use-filters";

export const Route = createFileRoute("/outcomes")({
  head: () => ({ meta: [{ title: "Health Outcomes & Disease — HealthNexus AI" }, { name: "description", content: "Health Outcomes & Disease in HealthNexus AI." }, { property: "og:title", content: "Health Outcomes & Disease — HealthNexus AI" }, { property: "og:description", content: "Health Outcomes & Disease in HealthNexus AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: OutcomesPage,
});

function OutcomesPage() {
  const scope = useScope();
  const { reset } = useFilters();
  const [metric, setMetric] = useState<PerfMetric>("excess_mortality_per_100k");

  const wt = (r: { system_id: number }) => scope.pop.get(r.system_id) ?? 0;
  const summary = useMemo(() => OUTCOME_METRICS.map((m) => ({ metric: m, value: wmean(scope.perf, (r) => r[m], wt) })), [scope]);
  const series = useMemo(() => quarterlySeries(scope, metric), [scope, metric]);
  const countries = useMemo(
    () => countryRows(scope).map((c) => ({ country: c.country_name, value: c.perf[metric] ?? 0 })).sort((a, b) => b.value - a.value),
    [scope, metric],
  );
  const regions = useMemo(() => regionRows(scope), [scope]);
  const def = METRICS[metric];

  const cols: Column<RegionRow>[] = [
    { key: "region", header: "Region", sortValue: (r) => r.system_name, render: (r) => (<div><div className="font-medium text-foreground">{r.system_name}</div><div className="text-[11px] text-muted-foreground">{r.country_name} · {r.area_type}</div></div>) },
    { key: "excess", header: "Excess mort.", align: "right", sortValue: (r) => r.perf.excess_mortality_per_100k, render: (r) => formatValue(r.perf.excess_mortality_per_100k, "excess_mortality_per_100k") },
    { key: "mort", header: "Mortality", align: "right", sortValue: (r) => r.perf.mortality_per_1000, render: (r) => formatValue(r.perf.mortality_per_1000, "mortality_per_1000") },
    { key: "readm", header: "30d readm", align: "right", sortValue: (r) => r.perf.readmission_30d_pct, render: (r) => formatValue(r.perf.readmission_30d_pct, "readmission_30d_pct") },
    { key: "cvd", header: "CVD %", align: "right", sortValue: (r) => r.perf.cardiovascular_prevalence_pct, render: (r) => formatValue(r.perf.cardiovascular_prevalence_pct, "cardiovascular_prevalence_pct") },
    { key: "diab", header: "Diabetes %", align: "right", sortValue: (r) => r.perf.diabetes_prevalence_pct, render: (r) => formatValue(r.perf.diabetes_prevalence_pct, "diabetes_prevalence_pct") },
    { key: "cancer", header: "Cancer /100k", align: "right", sortValue: (r) => r.perf.cancer_incidence_per_100k, render: (r) => formatValue(r.perf.cancer_incidence_per_100k, "cancer_incidence_per_100k") },
    { key: "resp", header: "Resp. %", align: "right", sortValue: (r) => r.perf.respiratory_illness_pct, render: (r) => formatValue(r.perf.respiratory_illness_pct, "respiratory_illness_pct") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Health Outcomes & Disease" subtitle="Seven mortality, readmission and disease burden indicators. Note that crude rates are not age-adjusted." />
      <FilterBar fields={["country", "who", "income", "model", "area", "from", "to", "phase"]} />

      {scope.perf.length === 0 ? (
        <EmptyState onReset={reset} />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {summary.map((s) => (
              <KpiCard key={s.metric} label={METRICS[s.metric].label} metric={s.metric} value={s.value} context="Period mean" />
            ))}
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard
              title={`Quarterly trend — ${def.label}`}
              subtitle={def.note ?? def.description}
              metric={metric}
              action={
                <Select value={metric} onValueChange={(v) => setMetric(v as PerfMetric)}>
                  <SelectTrigger className="h-8 w-[210px] text-xs" aria-label="Select outcome indicator"><SelectValue /></SelectTrigger>
                  <SelectContent>{OUTCOME_METRICS.map((m) => <SelectItem key={m} value={m}>{METRICS[m].label}</SelectItem>)}</SelectContent>
                </Select>
              }
              sourceNote="Population-weighted"
            >
              <ChartBox height={250}>
                <LineChart data={series} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={CHART_AXIS_TICK} tickLine={false} minTickGap={24} />
                  <YAxis tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} width={48} />
                  <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v: number) => [formatValue(v, metric), def.label]} />
                  <Line type="monotone" dataKey="value" stroke={CHART_COLORS[0]} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
                </LineChart>
              </ChartBox>
            </ChartCard>

            <ChartCard title={`Country comparison — ${def.label}`} subtitle="Population-weighted period mean" metric={metric} sourceNote="Crude rates reflect age structure differences across countries.">
              <ChartBox height={250}>
                <BarChart data={countries} layout="vertical" margin={{ top: 6, right: 18, left: 16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis type="number" tick={CHART_AXIS_TICK} tickLine={false} />
                  <YAxis type="category" dataKey="country" tick={CHART_AXIS_TICK} tickLine={false} width={88} />
                  <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v: number) => [formatValue(v, metric), def.label]} />
                  <Bar dataKey="value" fill={CHART_COLORS[1]} radius={[0, 3, 3, 0]} isAnimationActive={false} />
                </BarChart>
              </ChartBox>
            </ChartCard>
          </div>

          <ChartCard title="Regional health outcomes table" subtitle="Period averages across all seven outcome and disease indicators">
            <DataTable
              rows={regions}
              columns={cols}
              getRowKey={(r) => r.system_id}
              searchPlaceholder="Search region or country…"
              searchText={(r) => `${r.system_name} ${r.country_name}`}
              defaultSort={{ key: "excess", dir: "desc" }}
            />
          </ChartCard>

          <section className="rounded-lg border bg-card p-4">
            <h2 className="text-sm font-semibold text-foreground">Definitions & comparability notes (crude vs age-adjusted)</h2>
            <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {OUTCOME_METRICS.map((m) => {
                const d = METRICS[m];
                return (
                  <div key={m} className="rounded-md border bg-muted/30 p-3 text-xs">
                    <dt className="font-medium text-foreground">{d.label} <span className="font-normal text-muted-foreground">({d.unit})</span></dt>
                    <dd className="mt-1 text-muted-foreground">{d.description}</dd>
                    {d.note && <dd className="mt-1.5 text-[11px] text-warning-foreground">{d.note}</dd>}
                  </div>
                );
              })}
            </dl>
          </section>
        </>
      )}
      <LabelKey items={[
        { label: "Crude rate", description: "not adjusted for age" },
        { label: "Age-adjusted", description: "standardised for age differences" },
        { label: "30-day readmission", description: "return to hospital within 30 days" },
        { label: "Per 100k", description: "events per 100,000 people" },
      ]} />
    </div>
  );
}
