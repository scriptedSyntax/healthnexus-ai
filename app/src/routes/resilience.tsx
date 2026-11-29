import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CartesianGrid, Line, LineChart, ReferenceArea, Tooltip as ReTooltip, XAxis, YAxis } from "recharts";
import { ChartBox, CHART_AXIS_TICK, CHART_COLORS, CHART_TOOLTIP_STYLE, ChartCard } from "@/components/app/ChartCard";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EmptyState } from "@/components/app/EmptyState";
import { FilterBar } from "@/components/app/FilterBar";
import { PageHeader } from "@/components/app/PageHeader";
import { LabelKey } from "@/components/app/LabelKey";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { phaseSummary, quarterlySeries, recoveryProfile, type PhaseSummary, type RecoveryRow } from "@/lib/analytics/aggregate";
import { METRICS, formatNumber, formatValue } from "@/lib/data/metrics";
import type { PerfMetric } from "@/lib/data/types";
import { useFilters, useScope } from "@/lib/use-filters";

export const Route = createFileRoute("/resilience")({
  head: () => ({ meta: [{ title: "Resilience & Recovery — HealthNexus AI" }, { name: "description", content: "Resilience & Recovery in HealthNexus AI." }, { property: "og:title", content: "Resilience & Recovery — HealthNexus AI" }, { property: "og:description", content: "Resilience & Recovery in HealthNexus AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ResiliencePage,
});

const RESILIENCE_METRICS: PerfMetric[] = ["elective_wait_weeks", "icu_occupancy_pct", "ed_4hr_pct", "excess_mortality_per_100k", "readmission_30d_pct"];

function ResiliencePage() {
  const scope = useScope();
  const { reset } = useFilters();
  const [metric, setMetric] = useState<PerfMetric>("elective_wait_weeks");
  const def = METRICS[metric];

  const phases = useMemo(() => phaseSummary(scope, metric), [scope, metric]);
  const series = useMemo(() => quarterlySeries(scope, metric, scope.geoPerf, scope.allDates), [scope, metric]);
  const recovery = useMemo(() => recoveryProfile(scope, metric), [scope, metric]);

  const acutePoints = series.filter((s) => s.phase === "Acute Pandemic");
  const acuteStart = acutePoints[0]?.label;
  const acuteEnd = acutePoints[acutePoints.length - 1]?.label;

  const phaseCols: Column<PhaseSummary>[] = [
    { key: "phase", header: "Pandemic phase", render: (p) => <span className="font-medium text-foreground">{p.phase}</span> },
    { key: "range", header: "Quarter range", render: (p) => <span className="text-muted-foreground">{p.range}</span> },
    { key: "q", header: "Quarters", align: "right", render: (p) => p.quarters },
    { key: "val", header: def.label, align: "right", render: (p) => formatValue(p.value, metric) },
    {
      key: "delta",
      header: "vs Pre-Pandemic baseline",
      align: "right",
      render: (p) =>
        p.phase === "Pre-Pandemic"
          ? "Baseline"
          : p.deltaVsBaseline != null
            ? `${p.deltaVsBaseline >= 0 ? "+" : ""}${formatNumber(p.deltaVsBaseline, def.decimals)} ${def.shortUnit}`
            : "—",
    },
  ];

  const recCols: Column<RecoveryRow>[] = [
    { key: "region", header: "Region", sortValue: (r) => r.system_name, render: (r) => (<div><div className="font-medium text-foreground">{r.system_name}</div><div className="text-[11px] text-muted-foreground">{r.country_name} · {r.area_type}</div></div>) },
    { key: "base", header: "Pre-Pandemic", align: "right", sortValue: (r) => r.baseline, render: (r) => formatValue(r.baseline, metric) },
    { key: "acute", header: "Acute Pandemic", align: "right", sortValue: (r) => r.acute, render: (r) => formatValue(r.acute, metric) },
    { key: "post", header: "Post-Pandemic", align: "right", sortValue: (r) => r.latest, render: (r) => formatValue(r.latest, metric) },
    {
      key: "gap",
      header: "Post vs baseline",
      align: "right",
      sortValue: (r) => r.gap,
      render: (r) => (r.gap != null ? `${r.gap >= 0 ? "+" : ""}${formatNumber(r.gap, def.decimals)} ${def.shortUnit}` : "—"),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resilience & Recovery"
        subtitle="Performance across the four documented pandemic phases using all quarters for the selected geography."
        action={
          <Select value={metric} onValueChange={(v) => setMetric(v as PerfMetric)}>
            <SelectTrigger className="h-8 w-[210px] text-xs" aria-label="Select resilience metric"><SelectValue /></SelectTrigger>
            <SelectContent>{RESILIENCE_METRICS.map((m) => <SelectItem key={m} value={m}>{METRICS[m].label}</SelectItem>)}</SelectContent>
          </Select>
        }
      />
      <FilterBar fields={["country", "who", "income", "model", "area"]} />

      {scope.geoPerf.length === 0 ? (
        <EmptyState onReset={reset} />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {phases.map((p) => (
              <div key={p.phase} className="rounded-lg border bg-card p-4">
                <div className="text-xs font-semibold text-foreground">{p.phase}</div>
                <div className="text-[11px] text-muted-foreground">{p.range}</div>
                <div className="mt-2.5 text-2xl font-semibold text-foreground tabular">{formatValue(p.value, metric)}</div>
                <div className="mt-1 text-[11px] text-muted-foreground tabular">
                  {p.phase === "Pre-Pandemic"
                    ? "Baseline phase"
                    : p.deltaVsBaseline != null
                      ? `${p.deltaVsBaseline >= 0 ? "+" : ""}${formatNumber(p.deltaVsBaseline, def.decimals)} ${def.shortUnit} vs baseline`
                      : "—"}
                </div>
              </div>
            ))}
          </section>

          <ChartCard
            title={`Quarterly trajectory with acute pandemic shading — ${def.label}`}
            subtitle="Shaded band marks Acute Pandemic (2020 Q2 – 2021 Q3)"
            metric={metric}
            sourceNote="Phase comparisons are descriptive and non-causal"
          >
            <ChartBox height={270}>
              <LineChart data={series} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                {acuteStart && acuteEnd && <ReferenceArea x1={acuteStart} x2={acuteEnd} fill="var(--phase-shade)" />}
                <XAxis dataKey="label" tick={CHART_AXIS_TICK} tickLine={false} minTickGap={22} />
                <YAxis tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} width={48} />
                <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v: number) => [formatValue(v, metric), def.label]} />
                <Line type="monotone" dataKey="value" stroke={CHART_COLORS[0]} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
              </LineChart>
            </ChartBox>
          </ChartCard>

          <ChartCard title="Baseline vs pandemic phase summary" subtitle={`Population-weighted means for ${def.label}`} sourceNote="Population weights · Exact documented quarter ranges">
            <DataTable rows={phases} columns={phaseCols} getRowKey={(p) => p.phase} />
          </ChartCard>

          <ChartCard title="Regional recovery profile" subtitle={`Pre-pandemic baseline vs post-pandemic period mean for ${def.label}`} sourceNote="Descriptive comparison · Non-causal">
            <DataTable
              rows={recovery}
              columns={recCols}
              getRowKey={(r) => r.system_id}
              searchPlaceholder="Search region or country…"
              searchText={(r) => `${r.system_name} ${r.country_name}`}
              defaultSort={{ key: "gap", dir: "desc" }}
            />
          </ChartCard>
        </>
      )}
      <LabelKey items={[
        { label: "Baseline", description: "pre-pandemic reference period" },
        { label: "Acute Pandemic", description: "2020 Q2–2021 Q3" },
        { label: "Recovery", description: "2021 Q4–2022 Q4" },
        { label: "Post-Pandemic", description: "2023 Q1–2024 Q4" },
        { label: "Δ vs baseline", description: "change from baseline" },
      ]} />
    </div>
  );
}
