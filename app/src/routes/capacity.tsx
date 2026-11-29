import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CartesianGrid, Line, LineChart, ReferenceLine, Scatter, ScatterChart, Tooltip as ReTooltip, XAxis, YAxis } from "recharts";
import { ChartBox, CHART_AXIS_TICK, CHART_COLORS, CHART_TOOLTIP_STYLE, ChartCard } from "@/components/app/ChartCard";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EmptyState } from "@/components/app/EmptyState";
import { FilterBar } from "@/components/app/FilterBar";
import { KpiCard } from "@/components/app/KpiCard";
import { PageHeader } from "@/components/app/PageHeader";
import { LabelKey } from "@/components/app/LabelKey";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEFAULT_THRESHOLDS, pressureScore, quarterlySeries, regionRows, screen, wmean, type RegionRow, type Thresholds } from "@/lib/analytics/aggregate";
import { CAPACITY_METRICS, METRICS, formatNumber, formatValue } from "@/lib/data/metrics";
import type { PerfMetric } from "@/lib/data/types";
import { useFilters, useScope } from "@/lib/use-filters";

export const Route = createFileRoute("/capacity")({
  head: () => ({ meta: [{ title: "Capacity & Service Delivery — HealthNexus AI" }, { name: "description", content: "Capacity & Service Delivery in HealthNexus AI." }, { property: "og:title", content: "Capacity & Service Delivery — HealthNexus AI" }, { property: "og:description", content: "Capacity & Service Delivery in HealthNexus AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: CapacityPage,
});

function CapacityPage() {
  const scope = useScope();
  const { reset } = useFilters();
  const [metric, setMetric] = useState<PerfMetric>("icu_occupancy_pct");
  const [thresholds, setThresholds] = useState<Thresholds>(DEFAULT_THRESHOLDS);

  const updateThreshold = (k: keyof Thresholds, raw: string, min: number, max: number) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) return;
    setThresholds((prev) => ({ ...prev, [k]: Math.max(min, Math.min(max, n)) }));
  };

  const kpiVals = useMemo(() => {
    const wt = (r: { system_id: number }) => scope.pop.get(r.system_id) ?? 0;
    return CAPACITY_METRICS.map((m) => ({
      metric: m,
      value: wmean(scope.perf, (r) => r[m], wt),
    }));
  }, [scope]);

  const series = useMemo(() => quarterlySeries(scope, metric), [scope, metric]);
  const regions = useMemo(() => regionRows(scope), [scope]);

  const ranked = useMemo(
    () =>
      regions
        .map((r) => ({ row: r, screening: screen(r.perf, thresholds), score: pressureScore(r.perf, thresholds) }))
        .sort((a, b) => b.score - a.score),
    [regions, thresholds],
  );

  const scatterData = useMemo(
    () =>
      regions
        .filter((r) => r.perf.icu_occupancy_pct != null && r.perf.elective_wait_weeks != null)
        .map((r) => ({
          name: `${r.system_name} (${r.country_name})`,
          icu: r.perf.icu_occupancy_pct!,
          wait: r.perf.elective_wait_weeks!,
        })),
    [regions],
  );

  const deliveryStats = useMemo(() => {
    const hospitals = scope.systems.reduce((s, x) => s + (x.hospitals_count ?? 0), 0);
    const totalPopK = scope.systems.reduce((s, x) => s + (x.population_thousands ?? 0), 0);
    const counts = { review: 0, watch: 0, ok: 0 };
    ranked.forEach((x) => counts[x.screening.level]++);
    return { hospitals, totalPopK, counts };
  }, [scope.systems, ranked]);

  const cols: Column<{ row: RegionRow; screening: ReturnType<typeof screen>; score: number }>[] = [
    { key: "name", header: "Region", sortValue: (x) => x.row.system_name, render: (x) => (<div><div className="font-medium text-foreground">{x.row.system_name}</div><div className="text-[11px] text-muted-foreground">{x.row.country_name} · {x.row.area_type}</div></div>) },
    { key: "beds", header: "Beds / 1k", align: "right", sortValue: (x) => x.row.perf.beds_per_1000, render: (x) => formatValue(x.row.perf.beds_per_1000, "beds_per_1000") },
    { key: "icu", header: "ICU %", align: "right", sortValue: (x) => x.row.perf.icu_occupancy_pct, render: (x) => formatValue(x.row.perf.icu_occupancy_pct, "icu_occupancy_pct") },
    { key: "ed", header: "ED 4-hr %", align: "right", sortValue: (x) => x.row.perf.ed_4hr_pct, render: (x) => formatValue(x.row.perf.ed_4hr_pct, "ed_4hr_pct") },
    { key: "wait", header: "Elective wait", align: "right", sortValue: (x) => x.row.perf.elective_wait_weeks, render: (x) => formatValue(x.row.perf.elective_wait_weeks, "elective_wait_weeks") },
    { key: "alos", header: "ALOS", align: "right", sortValue: (x) => x.row.perf.avg_length_of_stay_days, render: (x) => formatValue(x.row.perf.avg_length_of_stay_days, "avg_length_of_stay_days") },
    { key: "readm", header: "30d readm", align: "right", sortValue: (x) => x.row.perf.readmission_30d_pct, render: (x) => formatValue(x.row.perf.readmission_30d_pct, "readmission_30d_pct") },
    { key: "status", header: "Screening", sortValue: (x) => x.score, render: (x) => <StatusBadge level={x.screening.level} /> },
  ];

  const def = METRICS[metric];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Capacity & Service Delivery"
        subtitle="Hospital bed supply, intensive care occupancy, emergency performance, waiting times, length of stay and 30-day readmissions."
      />
      <FilterBar fields={["country", "who", "area", "from", "to", "phase"]} />

      {scope.perf.length === 0 ? (
        <EmptyState onReset={reset} />
      ) : (
        <>
          <section aria-label="Capacity indicators" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {kpiVals.map((k) => (
              <KpiCard key={k.metric} label={METRICS[k.metric].label} metric={k.metric} value={k.value} context="Period weighted mean" />
            ))}
          </section>

          <section className="rounded-lg border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Screening thresholds (user-adjustable)</h2>
                <p className="text-xs text-muted-foreground">For analytical triage only — not clinical or regulatory standards. Two or more flags mark a region as Review; one marks Watch.</p>
              </div>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setThresholds(DEFAULT_THRESHOLDS)}>
                Reset thresholds
              </Button>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="t-icu" className="text-xs">ICU occupancy flag (≥ %)</Label>
                <Input id="t-icu" type="number" min={40} max={100} value={thresholds.icu} onChange={(e) => updateThreshold("icu", e.target.value, 40, 100)} className="h-8 text-xs tabular" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="t-wait" className="text-xs">Elective wait flag (≥ weeks)</Label>
                <Input id="t-wait" type="number" min={2} max={60} value={thresholds.wait} onChange={(e) => updateThreshold("wait", e.target.value, 2, 60)} className="h-8 text-xs tabular" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="t-ed" className="text-xs">ED 4-hour flag (&lt; %)</Label>
                <Input id="t-ed" type="number" min={30} max={100} value={thresholds.ed} onChange={(e) => updateThreshold("ed", e.target.value, 30, 100)} className="h-8 text-xs tabular" />
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard
              title={`Quarterly trend — ${def.label}`}
              subtitle={`${scope.geographyLabel} · ${scope.periodLabel}`}
              metric={metric}
              action={
                <Select value={metric} onValueChange={(v) => setMetric(v as PerfMetric)}>
                  <SelectTrigger className="h-8 w-[190px] text-xs" aria-label="Select capacity indicator">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CAPACITY_METRICS.map((m) => <SelectItem key={m} value={m}>{METRICS[m].label}</SelectItem>)}
                  </SelectContent>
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

            <ChartCard
              title="ICU occupancy vs elective waiting time"
              subtitle="Each point is one region's period mean; dashed lines mark your screening thresholds"
              sourceNote="Descriptive scatter only · Screening lines are user-set triage thresholds, not clinical targets"
            >
              <ChartBox height={250}>
                <ScatterChart margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" dataKey="icu" name="ICU occupancy" unit="%" tick={CHART_AXIS_TICK} domain={["auto", "auto"]} />
                  <YAxis type="number" dataKey="wait" name="Elective wait" unit=" wks" tick={CHART_AXIS_TICK} width={48} />
                  <ReferenceLine x={thresholds.icu} stroke="var(--warning)" strokeDasharray="4 4" />
                  <ReferenceLine y={thresholds.wait} stroke="var(--warning)" strokeDasharray="4 4" />
                  <ReTooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    contentStyle={CHART_TOOLTIP_STYLE}
                    formatter={(val: number, name: string) => [name === "ICU occupancy" ? `${val.toFixed(1)}%` : `${val.toFixed(1)} wks`, name]}
                    labelFormatter={(_, payload) => (payload?.[0]?.payload as { name?: string } | undefined)?.name ?? ""}
                  />
                  <Scatter data={scatterData} fill={CHART_COLORS[0]} fillOpacity={0.78} isAnimationActive={false} />
                </ScatterChart>
              </ChartBox>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <ChartCard
              title="Regional capacity ranking"
              subtitle="Ordered by combined distance from your screening thresholds"
              sourceNote="Period mean per region"
              className="lg:col-span-2"
            >
              <DataTable
                rows={ranked}
                columns={cols}
                getRowKey={(x) => x.row.system_id}
                searchPlaceholder="Search region or country…"
                searchText={(x) => `${x.row.system_name} ${x.row.country_name} ${x.row.area_type}`}
                pageSize={10}
              />
            </ChartCard>

            <ChartCard title="Service delivery summary" subtitle="Infrastructure & screening distribution in scope">
              <dl className="divide-y text-xs">
                <div className="flex items-center justify-between py-2.5"><dt className="text-muted-foreground">Regions in scope</dt><dd className="font-semibold tabular">{scope.systems.length}</dd></div>
                <div className="flex items-center justify-between py-2.5"><dt className="text-muted-foreground">Total hospitals</dt><dd className="font-semibold tabular">{formatNumber(deliveryStats.hospitals, 0)}</dd></div>
                <div className="flex items-center justify-between py-2.5"><dt className="text-muted-foreground">Covered population</dt><dd className="font-semibold tabular">{formatNumber(deliveryStats.totalPopK / 1000, 1)} M</dd></div>
                <div className="flex items-center justify-between py-2.5"><dt className="text-muted-foreground">Flagged: Review</dt><dd><StatusBadge level="review" label={`${deliveryStats.counts.review} regions`} /></dd></div>
                <div className="flex items-center justify-between py-2.5"><dt className="text-muted-foreground">Flagged: Watch</dt><dd><StatusBadge level="watch" label={`${deliveryStats.counts.watch} regions`} /></dd></div>
                <div className="flex items-center justify-between py-2.5"><dt className="text-muted-foreground">Within thresholds</dt><dd><StatusBadge level="ok" label={`${deliveryStats.counts.ok} regions`} /></dd></div>
              </dl>
            </ChartCard>
          </div>
        </>
      )}
      <LabelKey items={[
        { label: "ICU", description: "intensive care unit" },
        { label: "ED 4-hr", description: "emergency care within four hours" },
        { label: "ALOS", description: "average length of stay" },
        { label: "30d readm", description: "readmission within 30 days" },
        { label: "Review / Watch", description: "regions crossing adjustable thresholds" },
      ]} />
    </div>
  );
}
