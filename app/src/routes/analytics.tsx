import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CartesianGrid, Legend, Line, LineChart, Tooltip as ReTooltip, XAxis, YAxis } from "recharts";
import { ChartBox, CHART_AXIS_TICK, CHART_COLORS, CHART_TOOLTIP_STYLE, ChartCard } from "@/components/app/ChartCard";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EmptyState } from "@/components/app/EmptyState";
import { FilterBar } from "@/components/app/FilterBar";
import { PageHeader } from "@/components/app/PageHeader";
import { LabelKey } from "@/components/app/LabelKey";
import { ToneBadge } from "@/components/app/StatusBadge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { countryQuarterly, countryRows, regionRows, type CountryRow, type RegionRow } from "@/lib/analytics/aggregate";
import { METRICS, formatNumber, formatValue } from "@/lib/data/metrics";
import type { PerfMetric } from "@/lib/data/types";
import { useFilters, useScope } from "@/lib/use-filters";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/analytics")({
  head: () => ({ meta: [{ title: "Country & Regional Explorer — HealthNexus AI" }, { name: "description", content: "Country & Regional Explorer in HealthNexus AI." }, { property: "og:title", content: "Country & Regional Explorer — HealthNexus AI" }, { property: "og:description", content: "Country & Regional Explorer in HealthNexus AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ExplorerPage,
});

const MINI_METRICS: PerfMetric[] = ["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks"];

function ExplorerPage() {
  const scope = useScope();
  const { reset } = useFilters();
  const countries = useMemo(() => countryRows(scope), [scope]);
  const regions = useMemo(() => regionRows(scope), [scope]);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [profileCountryId, setProfileCountryId] = useState<number | null>(null);

  const activeIds = useMemo(() => {
    const valid = selectedIds.filter((id) => countries.some((c) => c.country_id === id));
    if (valid.length > 0) return valid;
    return countries.slice(0, 3).map((c) => c.country_id);
  }, [selectedIds, countries]);

  const toggleCountry = (id: number) => {
    setSelectedIds((prev) => {
      const base = prev.length ? prev.filter((x) => countries.some((c) => c.country_id === x)) : activeIds;
      if (base.includes(id)) return base.length > 1 ? base.filter((x) => x !== id) : base;
      return [...base.slice(0, 2), id];
    });
  };

  const selectedCountries = countries.filter((c) => activeIds.includes(c.country_id));
  const profileCountry = countries.find((c) => c.country_id === profileCountryId) ?? null;
  const profileRegions = regions.filter((r) => r.country_id === profileCountryId);

  const countryCols: Column<CountryRow>[] = [
    { key: "name", header: "Country", sortValue: (r) => r.country_name, render: (r) => (<div><div className="font-medium text-foreground">{r.country_name}</div><div className="text-[11px] text-muted-foreground">{r.who_region} · {r.healthcare_model}</div></div>) },
    { key: "regions", header: "Regions", align: "right", sortValue: (r) => r.regions, render: (r) => r.regions },
    { key: "beds", header: "Beds / 1k", align: "right", sortValue: (r) => r.perf.beds_per_1000, render: (r) => formatValue(r.perf.beds_per_1000, "beds_per_1000") },
    { key: "icu", header: "ICU %", align: "right", sortValue: (r) => r.perf.icu_occupancy_pct, render: (r) => formatValue(r.perf.icu_occupancy_pct, "icu_occupancy_pct") },
    { key: "ed", header: "ED 4-hr %", align: "right", sortValue: (r) => r.perf.ed_4hr_pct, render: (r) => formatValue(r.perf.ed_4hr_pct, "ed_4hr_pct") },
    { key: "wait", header: "Elective wait", align: "right", sortValue: (r) => r.perf.elective_wait_weeks, render: (r) => formatValue(r.perf.elective_wait_weeks, "elective_wait_weeks") },
    { key: "vacancy", header: "Vacancy (Annual)", align: "right", sortValue: (r) => r.workforce.vacancy_rate_pct, render: (r) => formatValue(r.workforce.vacancy_rate_pct, "vacancy_rate_pct") },
    { key: "spend", header: "Spend / cap", align: "right", sortValue: (r) => r.perf.health_spend_per_capita_usd, render: (r) => formatValue(r.perf.health_spend_per_capita_usd, "health_spend_per_capita_usd") },
  ];

  const regionCols: Column<RegionRow>[] = [
    { key: "region", header: "Region", sortValue: (r) => r.system_name, exportValue: (r) => r.system_name, render: (r) => (<div><div className="font-medium text-foreground">{r.system_name}</div><div className="text-[11px] text-muted-foreground">{r.system_code} · {r.area_type}</div></div>) },
    { key: "country", header: "Country", sortValue: (r) => r.country_name, exportValue: (r) => r.country_name, render: (r) => r.country_name },
    { key: "pop", header: "Pop (k)", align: "right", sortValue: (r) => r.population_thousands, render: (r) => formatNumber(r.population_thousands, 0) },
    { key: "beds", header: "Beds / 1k", align: "right", sortValue: (r) => r.perf.beds_per_1000, render: (r) => formatValue(r.perf.beds_per_1000, "beds_per_1000") },
    { key: "icu", header: "ICU %", align: "right", sortValue: (r) => r.perf.icu_occupancy_pct, render: (r) => formatValue(r.perf.icu_occupancy_pct, "icu_occupancy_pct") },
    { key: "ed", header: "ED 4-hr %", align: "right", sortValue: (r) => r.perf.ed_4hr_pct, render: (r) => formatValue(r.perf.ed_4hr_pct, "ed_4hr_pct") },
    { key: "wait", header: "Elective wait", align: "right", sortValue: (r) => r.perf.elective_wait_weeks, render: (r) => formatValue(r.perf.elective_wait_weeks, "elective_wait_weeks") },
    { key: "spend", header: "Spend / cap", align: "right", sortValue: (r) => r.perf.health_spend_per_capita_usd, render: (r) => formatValue(r.perf.health_spend_per_capita_usd, "health_spend_per_capita_usd") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Country & Regional Explorer" subtitle="Compare up to three countries side by side and inspect regional performance tables (no maps — fictional regions)." />
      <FilterBar fields={["who", "income", "model", "area", "from", "to", "phase"]} />

      {countries.length === 0 ? (
        <EmptyState onReset={reset} />
      ) : (
        <>
          <section className="rounded-lg border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Select up to 3 countries to compare</h2>
                <p className="text-xs text-muted-foreground">Click a country row below to open its full profile slide-over.</p>
              </div>
              <ToneBadge tone="teal">{activeIds.length} / 3 selected</ToneBadge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {countries.map((c) => {
                const on = activeIds.includes(c.country_id);
                return (
                  <button
                    key={c.country_id}
                    type="button"
                    onClick={() => toggleCountry(c.country_id)}
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                      on ? "border-primary bg-accent text-accent-foreground" : "border-border bg-background text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {c.country_name}
                  </button>
                );
              })}
            </div>
          </section>

          <ChartCard
            title="Country comparison"
            subtitle="Population-weighted period averages · Click any country to open profile"
            sourceNote="Population weights · Latest annual workforce survey"
          >
            <DataTable
              rows={selectedCountries}
              columns={countryCols}
              getRowKey={(r) => r.country_id}
              onRowClick={(r) => setProfileCountryId(r.country_id)}
            />
          </ChartCard>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {MINI_METRICS.map((m) => {
              const data = countryQuarterly(scope, m, activeIds);
              return (
                <ChartCard key={m} title={METRICS[m].label} metric={m} sourceNote="Quarterly series · Population-weighted">
                  <ChartBox height={210}>
                    <LineChart data={data} margin={{ top: 6, right: 10, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="label" tick={CHART_AXIS_TICK} tickLine={false} minTickGap={28} />
                      <YAxis tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} width={44} />
                      <ReTooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: "11px" }} />
                      {selectedCountries.map((c, idx) => (
                        <Line key={c.country_id} type="monotone" dataKey={`c${c.country_id}`} name={c.country_name} stroke={CHART_COLORS[idx % CHART_COLORS.length]} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
                      ))}
                    </LineChart>
                  </ChartBox>
                </ChartCard>
              );
            })}
          </div>

          <ChartCard
            title="Regional performance table"
            subtitle={`${regions.length} fictional regions in current scope · Click a row to view its country profile`}
            sourceNote="Period mean per region · Export downloads all filtered/sorted rows currently matching search"
          >
            <DataTable
              rows={regions}
              columns={regionCols}
              getRowKey={(r) => r.system_id}
              searchPlaceholder="Search region, code, country or area…"
              searchText={(r) => `${r.system_name} ${r.system_code} ${r.country_name} ${r.area_type}`}
              defaultSort={{ key: "icu", dir: "desc" }}
              pageSize={10}
              exportFileName="healthnexus-regions.csv"
              onRowClick={(r) => setProfileCountryId(r.country_id)}
            />
          </ChartCard>
        </>
      )}

      <Sheet open={profileCountry != null} onOpenChange={(open) => !open && setProfileCountryId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {profileCountry && (
            <>
              <SheetHeader>
                <SheetTitle>{profileCountry.country_name} ({profileCountry.iso3})</SheetTitle>
                <SheetDescription>{profileCountry.who_region} · {profileCountry.income_group} · {profileCountry.healthcare_model}</SheetDescription>
              </SheetHeader>
              <div className="mt-5 space-y-5 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    ["Beds per 1,000", formatValue(profileCountry.perf.beds_per_1000, "beds_per_1000")],
                    ["ICU occupancy", formatValue(profileCountry.perf.icu_occupancy_pct, "icu_occupancy_pct")],
                    ["ED 4-hr performance", formatValue(profileCountry.perf.ed_4hr_pct, "ed_4hr_pct")],
                    ["Elective wait", formatValue(profileCountry.perf.elective_wait_weeks, "elective_wait_weeks")],
                    [`Vacancy (${profileCountry.workforceYear ?? "—"})`, formatValue(profileCountry.workforce.vacancy_rate_pct, "vacancy_rate_pct")],
                    ["Spend per capita", formatValue(profileCountry.perf.health_spend_per_capita_usd, "health_spend_per_capita_usd")],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-md border bg-muted/40 p-2.5">
                      <div className="text-[11px] text-muted-foreground">{k}</div>
                      <div className="mt-0.5 text-sm font-semibold text-foreground tabular">{v}</div>
                    </div>
                  ))}
                </div>
                <div>
                  <h3 className="mb-2 text-xs font-semibold text-foreground">Regions in {profileCountry.country_name} ({profileRegions.length})</h3>
                  <div className="divide-y rounded-md border">
                    {profileRegions.map((r) => (
                      <div key={r.system_id} className="flex items-center justify-between px-3 py-2">
                        <div>
                          <div className="font-medium text-foreground">{r.system_name}</div>
                          <div className="text-[11px] text-muted-foreground">{r.area_type} · {formatNumber(r.population_thousands, 0)}k pop · {r.hospitals_count ?? "—"} hospitals</div>
                        </div>
                        <div className="text-right tabular">
                          <div className="font-medium text-foreground">ICU {formatValue(r.perf.icu_occupancy_pct, "icu_occupancy_pct")}</div>
                          <div className="text-[11px] text-muted-foreground">Wait {formatValue(r.perf.elective_wait_weeks, "elective_wait_weeks")}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      <LabelKey items={[
        { label: "ICU", description: "intensive care unit" },
        { label: "ED 4-hr", description: "emergency care within four hours" },
        { label: "Beds / 1k", description: "beds per 1,000 people" },
        { label: "Spend / cap", description: "spending per person" },
        { label: "Pop (k)", description: "population in thousands" },
      ]} />
    </div>
  );
}
