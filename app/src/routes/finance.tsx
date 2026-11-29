import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CartesianGrid, Line, LineChart, Scatter, ScatterChart, Tooltip as ReTooltip, XAxis, YAxis } from "recharts";
import { ChartBox, CHART_AXIS_TICK, CHART_COLORS, CHART_TOOLTIP_STYLE, ChartCard } from "@/components/app/ChartCard";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EmptyState } from "@/components/app/EmptyState";
import { FilterBar } from "@/components/app/FilterBar";
import { KpiCard } from "@/components/app/KpiCard";
import { PageHeader } from "@/components/app/PageHeader";
import { LabelKey } from "@/components/app/LabelKey";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { countryRows, quarterlySeries, wmean, type CountryRow } from "@/lib/analytics/aggregate";
import { METRICS, formatValue } from "@/lib/data/metrics";
import { useFilters, useScope } from "@/lib/use-filters";

export const Route = createFileRoute("/finance")({
  head: () => ({ meta: [{ title: "Spending & Resource Efficiency — HealthNexus AI" }, { name: "description", content: "Spending & Resource Efficiency in HealthNexus AI." }, { property: "og:title", content: "Spending & Resource Efficiency — HealthNexus AI" }, { property: "og:description", content: "Spending & Resource Efficiency in HealthNexus AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: FinancePage,
});

function FinancePage() {
  const scope = useScope();
  const { reset } = useFilters();
  const [compareMetric, setCompareMetric] = useState<"ed_4hr_pct" | "elective_wait_weeks">("ed_4hr_pct");

  const wt = (r: { system_id: number }) => scope.pop.get(r.system_id) ?? 0;
  const spendSeries = useMemo(() => quarterlySeries(scope, "health_spend_per_capita_usd"), [scope]);
  const spendAvg = useMemo(() => wmean(scope.perf, (r) => r.health_spend_per_capita_usd, wt), [scope]);
  const firstVal = spendSeries.find((p) => p.value != null)?.value ?? null;
  const lastPoint = [...spendSeries].reverse().find((p) => p.value != null);

  const countries = useMemo(() => countryRows(scope), [scope]);
  const spendVsBeds = useMemo(
    () => countries.filter((c) => c.perf.health_spend_per_capita_usd != null && c.perf.beds_per_1000 != null).map((c) => ({ name: c.country_name, spend: c.perf.health_spend_per_capita_usd!, beds: c.perf.beds_per_1000! })),
    [countries],
  );
  const spendVsAccess = useMemo(
    () => countries.filter((c) => c.perf.health_spend_per_capita_usd != null && c.perf[compareMetric] != null).map((c) => ({ name: c.country_name, spend: c.perf.health_spend_per_capita_usd!, y: c.perf[compareMetric]! })),
    [countries, compareMetric],
  );

  const cols: Column<CountryRow>[] = [
    { key: "country", header: "Country", sortValue: (r) => r.country_name, render: (r) => (<div><div className="font-medium text-foreground">{r.country_name}</div><div className="text-[11px] text-muted-foreground">{r.income_group} · {r.healthcare_model}</div></div>) },
    { key: "spend", header: "Spend / capita", align: "right", sortValue: (r) => r.perf.health_spend_per_capita_usd, render: (r) => formatValue(r.perf.health_spend_per_capita_usd, "health_spend_per_capita_usd") },
    { key: "beds", header: "Beds / 1k", align: "right", sortValue: (r) => r.perf.beds_per_1000, render: (r) => formatValue(r.perf.beds_per_1000, "beds_per_1000") },
    { key: "ed", header: "ED 4-hr %", align: "right", sortValue: (r) => r.perf.ed_4hr_pct, render: (r) => formatValue(r.perf.ed_4hr_pct, "ed_4hr_pct") },
    { key: "wait", header: "Elective wait", align: "right", sortValue: (r) => r.perf.elective_wait_weeks, render: (r) => formatValue(r.perf.elective_wait_weeks, "elective_wait_weeks") },
    { key: "doc", header: "Doctors / 1k", align: "right", sortValue: (r) => r.workforce.doctors_per_1000, render: (r) => formatValue(r.workforce.doctors_per_1000, "doctors_per_1000") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Spending & Resource Efficiency" subtitle="Annualised health spending per capita in current USD alongside hospital capacity and access indicators." />
      <FilterBar fields={["country", "who", "income", "model", "from", "to", "phase"]} />

      <div className="rounded-md border border-warning/40 bg-warning-soft/70 px-3.5 py-2.5 text-xs text-warning-foreground">
        <strong>Methodological note:</strong> Charts below show descriptive comparisons only — not proof of efficiency or causation. Values are current USD (not PPP-adjusted).
      </div>

      {scope.perf.length === 0 ? (
        <EmptyState onReset={reset} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="space-y-3">
              <KpiCard
                label="Health spend per capita (latest)"
                metric="health_spend_per_capita_usd"
                value={lastPoint?.value ?? null}
                change={lastPoint?.value != null && firstVal != null ? lastPoint.value - firstVal : null}
                changeLabel="vs start"
                context={`${lastPoint?.label ?? "—"} · annualised current USD`}
              />
              <KpiCard
                label="Period weighted average"
                metric="health_spend_per_capita_usd"
                value={spendAvg}
                context="Population-weighted"
              />
            </div>

            <ChartCard
              title="Quarterly health spend per capita trend"
              subtitle="Annualised current USD · Population-weighted across selected scope"
              metric="health_spend_per_capita_usd"
              className="lg:col-span-2"
            >
              <ChartBox height={230}>
                <LineChart data={spendSeries} margin={{ top: 8, right: 16, left: 6, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={CHART_AXIS_TICK} tickLine={false} minTickGap={24} />
                  <YAxis tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => `$${v}`} />
                  <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v: number) => [formatValue(v, "health_spend_per_capita_usd"), "Spend / capita"]} />
                  <Line type="monotone" dataKey="value" stroke={CHART_COLORS[0]} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
                </LineChart>
              </ChartBox>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard title="Spend per capita vs beds per 1,000" subtitle="Country period averages · Descriptive comparison only" sourceNote="Descriptive comparison — not proof of efficiency or causation.">
              <ChartBox height={250}>
                <ScatterChart margin={{ top: 8, right: 16, left: 6, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" dataKey="spend" name="Spend / capita" tick={CHART_AXIS_TICK} tickFormatter={(v: number) => `$${v}`} />
                  <YAxis type="number" dataKey="beds" name="Beds / 1,000" tick={CHART_AXIS_TICK} width={44} />
                  <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(_, p) => (p?.[0]?.payload as { name?: string } | undefined)?.name ?? ""} />
                  <Scatter data={spendVsBeds} fill={CHART_COLORS[0]} fillOpacity={0.85} isAnimationActive={false} />
                </ScatterChart>
              </ChartBox>
            </ChartCard>

            <ChartCard
              title={`Spend per capita vs ${METRICS[compareMetric].label}`}
              subtitle="Country period averages · Descriptive comparison only"
              action={
                <Select value={compareMetric} onValueChange={(v) => setCompareMetric(v as "ed_4hr_pct" | "elective_wait_weeks")}>
                  <SelectTrigger className="h-8 w-[165px] text-xs" aria-label="Select access metric"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ed_4hr_pct">ED 4-hour (%)</SelectItem>
                    <SelectItem value="elective_wait_weeks">Elective wait (wks)</SelectItem>
                  </SelectContent>
                </Select>
              }
              sourceNote="Descriptive comparison — not proof of efficiency or causation."
            >
              <ChartBox height={250}>
                <ScatterChart margin={{ top: 8, right: 16, left: 6, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" dataKey="spend" name="Spend / capita" tick={CHART_AXIS_TICK} tickFormatter={(v: number) => `$${v}`} />
                  <YAxis type="number" dataKey="y" name={METRICS[compareMetric].label} tick={CHART_AXIS_TICK} width={48} />
                  <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(_, p) => (p?.[0]?.payload as { name?: string } | undefined)?.name ?? ""} />
                  <Scatter data={spendVsAccess} fill={CHART_COLORS[1]} fillOpacity={0.85} isAnimationActive={false} />
                </ScatterChart>
              </ChartBox>
            </ChartCard>
          </div>

          <ChartCard title="Country spending & resource comparison" subtitle="Population-weighted period averages" sourceNote="Descriptive comparisons only">
            <DataTable rows={countries} columns={cols} getRowKey={(r) => r.country_id} defaultSort={{ key: "spend", dir: "desc" }} />
          </ChartCard>
        </>
      )}
      <LabelKey items={[
        { label: "Current USD", description: "not adjusted for inflation" },
        { label: "Annualised", description: "expressed as a yearly amount" },
        { label: "Per capita", description: "per person" },
        { label: "Beds / 1k", description: "beds per 1,000 people" },
      ]} />
    </div>
  );
}
