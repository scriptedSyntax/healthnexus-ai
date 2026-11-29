import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Scatter, ScatterChart, Tooltip as ReTooltip, XAxis, YAxis } from "recharts";
import { ChartBox, CHART_AXIS_TICK, CHART_COLORS, CHART_TOOLTIP_STYLE, ChartCard } from "@/components/app/ChartCard";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EmptyState } from "@/components/app/EmptyState";
import { FilterBar } from "@/components/app/FilterBar";
import { KpiCard } from "@/components/app/KpiCard";
import { PageHeader } from "@/components/app/PageHeader";
import { LabelKey } from "@/components/app/LabelKey";
import { ToneBadge } from "@/components/app/StatusBadge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { alignWorkforceToYear, annualWorkforce, countryRows, regionRows, type CountryRow, type RegionRow } from "@/lib/analytics/aggregate";
import { METRICS, WORKFORCE_METRICS, formatValue } from "@/lib/data/metrics";
import type { PerfMetric } from "@/lib/data/types";
import { useFilters, useScope } from "@/lib/use-filters";

export const Route = createFileRoute("/workforce")({
  head: () => ({ meta: [{ title: "Workforce Intelligence — HealthNexus AI" }, { name: "description", content: "Workforce Intelligence in HealthNexus AI." }, { property: "og:title", content: "Workforce Intelligence — HealthNexus AI" }, { property: "og:description", content: "Workforce Intelligence in HealthNexus AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: WorkforcePage,
});

function WorkforcePage() {
  const scope = useScope();
  const { reset } = useFilters();

  const surveyYears = useMemo(
    () => [...new Set(scope.workforce.map((w) => w.survey_year))].sort((a, b) => a - b),
    [scope.workforce],
  );
  const latestYear = surveyYears[surveyYears.length - 1] ?? 2024;
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const activeYear = selectedYear && surveyYears.includes(selectedYear) ? selectedYear : latestYear;
  const [perfMetric, setPerfMetric] = useState<PerfMetric>("elective_wait_weeks");

  const trendData = useMemo(() => {
    const vac = new Map(annualWorkforce(scope, "vacancy_rate_pct").map((p) => [p.year, p.value]));
    const burn = new Map(annualWorkforce(scope, "burnout_index").map((p) => [p.year, p.value]));
    return surveyYears.map((y) => ({ year: String(y), vacancy: vac.get(y) ?? null, burnout: burn.get(y) ?? null }));
  }, [scope, surveyYears]);

  const countries = useMemo(() => countryRows(scope), [scope]);
  const regions = useMemo(() => regionRows(scope), [scope]);

  const kpis = useMemo(() => {
    return WORKFORCE_METRICS.map((m) => {
      const pts = annualWorkforce(scope, m);
      const last = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      return {
        metric: m,
        value: last?.value ?? null,
        change: last?.value != null && prev?.value != null ? last.value - prev.value : null,
        prevYear: prev?.year,
        year: last?.year,
      };
    });
  }, [scope]);

  const densityBars = useMemo(
    () =>
      countries
        .map((c) => ({
          country: c.country_name,
          doctors: c.workforce.doctors_per_1000 ?? 0,
          nurses: c.workforce.nurses_per_1000 ?? 0,
        }))
        .sort((a, b) => b.nurses - a.nurses),
    [countries],
  );

  const vacBurnScatter = useMemo(
    () =>
      regions
        .filter((r) => r.workforce.vacancy_rate_pct != null && r.workforce.burnout_index != null)
        .map((r) => ({ name: `${r.system_name} (${r.country_name})`, vacancy: r.workforce.vacancy_rate_pct!, burnout: r.workforce.burnout_index! })),
    [regions],
  );

  const alignedPairs = useMemo(
    () => alignWorkforceToYear(scope, "vacancy_rate_pct", perfMetric, activeYear),
    [scope, perfMetric, activeYear],
  );

  const countryCols: Column<CountryRow>[] = [
    { key: "country", header: "Country", sortValue: (r) => r.country_name, render: (r) => <span className="font-medium text-foreground">{r.country_name}</span> },
    { key: "year", header: "Survey year", align: "right", sortValue: (r) => r.workforceYear, render: (r) => r.workforceYear ?? "—" },
    { key: "doc", header: "Doctors / 1k", align: "right", sortValue: (r) => r.workforce.doctors_per_1000, render: (r) => formatValue(r.workforce.doctors_per_1000, "doctors_per_1000") },
    { key: "nur", header: "Nurses / 1k", align: "right", sortValue: (r) => r.workforce.nurses_per_1000, render: (r) => formatValue(r.workforce.nurses_per_1000, "nurses_per_1000") },
    { key: "vac", header: "Vacancy %", align: "right", sortValue: (r) => r.workforce.vacancy_rate_pct, render: (r) => formatValue(r.workforce.vacancy_rate_pct, "vacancy_rate_pct") },
    { key: "burn", header: "Burnout idx", align: "right", sortValue: (r) => r.workforce.burnout_index, render: (r) => formatValue(r.workforce.burnout_index, "burnout_index") },
    { key: "intl", header: "Intl recruits", align: "right", sortValue: (r) => r.workforce.international_recruit_pct, render: (r) => formatValue(r.workforce.international_recruit_pct, "international_recruit_pct") },
  ];

  const regionCols: Column<RegionRow>[] = [
    { key: "region", header: "Region", sortValue: (r) => r.system_name, render: (r) => (<div><div className="font-medium text-foreground">{r.system_name}</div><div className="text-[11px] text-muted-foreground">{r.country_name} · {r.area_type}</div></div>) },
    { key: "year", header: "Survey year", align: "right", sortValue: (r) => r.workforceYear, render: (r) => r.workforceYear ?? "—" },
    { key: "doc", header: "Doctors / 1k", align: "right", sortValue: (r) => r.workforce.doctors_per_1000, render: (r) => formatValue(r.workforce.doctors_per_1000, "doctors_per_1000") },
    { key: "nur", header: "Nurses / 1k", align: "right", sortValue: (r) => r.workforce.nurses_per_1000, render: (r) => formatValue(r.workforce.nurses_per_1000, "nurses_per_1000") },
    { key: "vac", header: "Vacancy %", align: "right", sortValue: (r) => r.workforce.vacancy_rate_pct, render: (r) => formatValue(r.workforce.vacancy_rate_pct, "vacancy_rate_pct") },
    { key: "burn", header: "Burnout idx", align: "right", sortValue: (r) => r.workforce.burnout_index, render: (r) => formatValue(r.workforce.burnout_index, "burnout_index") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workforce Intelligence"
        subtitle="Annual clinical staffing density, vacancies, staff burnout, and year-aligned associations with service performance."
        action={<ToneBadge tone="teal">Annual workforce survey</ToneBadge>}
      />
      <FilterBar fields={["country", "who", "income", "area", "from", "to"]} />

      {scope.workforce.length === 0 ? (
        <EmptyState onReset={reset} />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {kpis.map((k) => (
              <KpiCard
                key={k.metric}
                label={METRICS[k.metric].label}
                metric={k.metric}
                value={k.value}
                change={k.change}
                changeLabel={k.prevYear ? `vs ${k.prevYear}` : ""}
                context={`Annual workforce survey · ${k.year ?? "—"}`}
                grain="Annual"
              />
            ))}
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard
              title="Vacancy rate & burnout index over time"
              subtitle="Annual workforce survey · Population-weighted using supplied regional populations"
              sourceNote="Annual workforce survey · One observation per region per year"
            >
              <ChartBox height={250}>
                <LineChart data={trendData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="year" tick={CHART_AXIS_TICK} tickLine={false} />
                  <YAxis yAxisId="left" tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} width={44} unit="%" />
                  <YAxis yAxisId="right" orientation="right" tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} width={44} />
                  <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Line yAxisId="left" type="monotone" dataKey="vacancy" name="Vacancy rate (%)" stroke={CHART_COLORS[0]} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
                  <Line yAxisId="right" type="monotone" dataKey="burnout" name="Burnout index (0–100)" stroke={CHART_COLORS[3]} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
                </LineChart>
              </ChartBox>
            </ChartCard>

            <ChartCard
              title="Doctors & nurses per 1,000 population"
              subtitle={`Annual workforce survey · Latest survey year (${latestYear}) by country`}
              sourceNote="Annual workforce survey · Population-weighted"
            >
              <ChartBox height={250}>
                <BarChart data={densityBars} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="country" tick={CHART_AXIS_TICK} tickLine={false} />
                  <YAxis tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} width={40} />
                  <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="doctors" name="Doctors / 1k" fill={CHART_COLORS[0]} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="nurses" name="Nurses / 1k" fill={CHART_COLORS[2]} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ChartBox>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard
              title="Vacancy rate vs staff burnout index"
              subtitle={`Annual workforce survey · Regional observations (${latestYear})`}
              sourceNote="Annual workforce survey · Descriptive association only"
            >
              <ChartBox height={250}>
                <ScatterChart margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" dataKey="vacancy" name="Vacancy rate" unit="%" tick={CHART_AXIS_TICK} />
                  <YAxis type="number" dataKey="burnout" name="Burnout index" tick={CHART_AXIS_TICK} width={44} />
                  <ReTooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelFormatter={(_, payload) => (payload?.[0]?.payload as { name?: string } | undefined)?.name ?? ""}
                  />
                  <Scatter data={vacBurnScatter} fill={CHART_COLORS[1]} fillOpacity={0.78} isAnimationActive={false} />
                </ScatterChart>
              </ChartBox>
            </ChartCard>

            <ChartCard
              title={`Year-aligned comparison (${activeYear})`}
              subtitle="Annual workforce survey joined on system_id + year to yearly average performance — shows association, not causation"
              action={
                <div className="flex items-center gap-2">
                  <Select value={String(activeYear)} onValueChange={(v) => setSelectedYear(Number(v))}>
                    <SelectTrigger className="h-8 w-[92px] text-xs" aria-label="Survey year"><SelectValue /></SelectTrigger>
                    <SelectContent>{surveyYears.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={perfMetric} onValueChange={(v) => setPerfMetric(v as PerfMetric)}>
                    <SelectTrigger className="h-8 w-[155px] text-xs" aria-label="Performance metric"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="elective_wait_weeks">Elective wait (wks)</SelectItem>
                      <SelectItem value="ed_4hr_pct">ED 4-hour (%)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              }
              sourceNote={`Annual workforce survey (${activeYear}) aligned to ${activeYear} quarterly mean of ${METRICS[perfMetric].label} · Never duplicated onto quarters`}
            >
              <ChartBox height={250}>
                <ScatterChart margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" dataKey="x" name="Vacancy rate" unit="%" tick={CHART_AXIS_TICK} />
                  <YAxis type="number" dataKey="y" name={METRICS[perfMetric].label} tick={CHART_AXIS_TICK} width={48} />
                  <ReTooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    contentStyle={CHART_TOOLTIP_STYLE}
                    formatter={(val: number, name: string) => [name === "Vacancy rate" ? `${val.toFixed(1)}%` : formatValue(val, perfMetric), name]}
                    labelFormatter={(_, payload) => {
                      const p = payload?.[0]?.payload as { label?: string; country?: string } | undefined;
                      return p ? `${p.label} (${p.country})` : "";
                    }}
                  />
                  <Scatter data={alignedPairs} fill={CHART_COLORS[0]} fillOpacity={0.78} isAnimationActive={false} />
                </ScatterChart>
              </ChartBox>
            </ChartCard>
          </div>

          <ChartCard
            title="Workforce rankings — Annual workforce survey"
            subtitle={`Latest survey year in scope (${latestYear})`}
            sourceNote="Annual workforce survey"
          >
            <Tabs defaultValue="countries">
              <TabsList className="mb-3 h-8">
                <TabsTrigger value="countries" className="text-xs">Countries ({countries.length})</TabsTrigger>
                <TabsTrigger value="regions" className="text-xs">Regions ({regions.length})</TabsTrigger>
              </TabsList>
              <TabsContent value="countries">
                <DataTable rows={countries} columns={countryCols} getRowKey={(r) => r.country_id} defaultSort={{ key: "vac", dir: "desc" }} />
              </TabsContent>
              <TabsContent value="regions">
                <DataTable
                  rows={regions}
                  columns={regionCols}
                  getRowKey={(r) => r.system_id}
                  searchPlaceholder="Search region or country…"
                  searchText={(r) => `${r.system_name} ${r.country_name}`}
                  defaultSort={{ key: "vac", dir: "desc" }}
                />
              </TabsContent>
            </Tabs>
          </ChartCard>
        </>
      )}
      <LabelKey items={[
        { label: "Vacancy rate", description: "unfilled clinical posts" },
        { label: "Burnout index", description: "reported staff burnout measure" },
        { label: "Per 1,000", description: "staff count per 1,000 people" },
        { label: "Annual survey", description: "one record per survey year" },
      ]} />
    </div>
  );
}
