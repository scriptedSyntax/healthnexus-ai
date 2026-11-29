import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ChartCard } from "@/components/app/ChartCard";
import { CsvDropZone } from "@/components/app/CsvDropZone";
import { DataTable, type Column } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { LabelKey } from "@/components/app/LabelKey";
import { ToneBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { computeQuality } from "@/lib/analytics/quality";
import { FILE_SPECS } from "@/lib/data/csv";
import { METRICS, formatNumber, type MetricDef } from "@/lib/data/metrics";
import { clearStoredUploads, useDataState } from "@/lib/data/store";

export const Route = createFileRoute("/data-methodology")({
  head: () => ({ meta: [{ title: "Data & Methodology — HealthNexus AI" }, { name: "description", content: "Data & Methodology in HealthNexus AI." }, { property: "og:title", content: "Data & Methodology — HealthNexus AI" }, { property: "og:description", content: "Data & Methodology in HealthNexus AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DataMethodologyPage,
});

const EXTERNAL_SOURCES = [
  { name: "WHO Global Health Observatory", scope: "Mortality, disease burden, workforce density" },
  { name: "OECD Health Statistics", scope: "Beds, hospital activity, waiting times, health spending" },
  { name: "World Bank World Development Indicators", scope: "Population, income classifications, macro spending" },
];

function DataMethodologyPage() {
  const { dataset, source, uploads, validCount, loading, storageConfigured, storageError } = useDataState();
  const quality = useMemo(() => computeQuality(dataset), [dataset]);
  const metricRows = useMemo(() => Object.values(METRICS), []);

  const dictCols: Column<MetricDef>[] = [
    { key: "label", header: "Indicator", sortValue: (m) => m.label, render: (m) => <span className="font-medium text-foreground">{m.label}</span> },
    { key: "key", header: "Column", sortValue: (m) => m.key, render: (m) => <span className="font-mono text-[11px]">{m.key}</span> },
    { key: "unit", header: "Unit", render: (m) => m.unit },
    { key: "grain", header: "Grain", sortValue: (m) => m.grain, render: (m) => <ToneBadge tone={m.grain === "Annual" ? "amber" : "neutral"}>{m.grain}</ToneBadge> },
    { key: "source", header: "Source file", render: (m) => <span className="font-mono text-[11px]">{m.source}</span> },
    { key: "note", header: "Methodological note", render: (m) => <span className="text-muted-foreground">{m.note ?? "—"}</span> },
  ];

  const handleClear = async () => {
    if (!window.confirm("Remove all five saved CSV files from persistent storage?")) return;
    try {
      await clearStoredUploads();
      toast.success("Saved CSV records cleared.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The saved files could not be cleared.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data & Methodology"
        subtitle="Inspect saved data, upload CSV files, and review joins, quality checks and definitions."
        action={
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => void handleClear()} disabled={loading || validCount === 0}>
            <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Clear saved records
          </Button>
        }
      />

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <ToneBadge tone={source === "uploaded" ? "green" : validCount ? "amber" : "neutral"}>
              {loading ? "Loading saved records" : source === "uploaded" ? "All five CSVs saved" : validCount ? "Partial upload" : "No dataset uploaded"}
            </ToneBadge>
            <span className="text-xs text-muted-foreground">{validCount} of {FILE_SPECS.length} CSVs validated</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {source === "uploaded"
              ? "All five saved CSVs are loaded into the analytics workspace. The uploaded values remain stored in your connected database."
              : loading
                ? "Checking persistent storage for saved CSVs."
                : validCount
                  ? "Files are saved. Analytics stay blank until all five CSVs are uploaded and their joins validate."
                  : "No records are loaded. Upload all five CSV files to populate the analytics workspace."}
          </p>
          {!storageConfigured && !loading && (
            <p className="mt-2 text-xs text-warning-foreground">
              {storageError ?? "Persistent storage is not connected yet. Set DATABASE_URL on the server."}
            </p>
          )}
        </div>
      </section>

      <section aria-label="CSV upload drop zones" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Upload CSV files</h2>
            <p className="mt-1 text-xs text-muted-foreground">Sample downloads contain the exact column headings each file needs.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {FILE_SPECS.map((spec) => (
            <CsvDropZone key={spec.key} spec={spec} record={uploads[spec.key]} />
          ))}
        </div>
      </section>

      <section aria-label="Active dataset summary" className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Active tables ({source === "uploaded" ? "Uploaded CSVs" : "Waiting for uploads"})</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {quality.map((q) => (
            <div key={q.key} className="rounded-lg border bg-card p-3.5 text-xs">
              <div className="truncate font-mono font-semibold text-foreground" title={q.fileName}>{q.fileName}</div>
              <div className="mt-1 text-muted-foreground">{q.grain}</div>
              <div className="mt-2.5 text-lg font-semibold text-foreground tabular">{q.rowCount.toLocaleString()} rows</div>
              <div className="mt-1 text-[11px] text-muted-foreground">{q.yearsCovered}</div>
              <div className="mt-2">
                <ToneBadge tone={source === "uploaded" ? "green" : "neutral"}>{source === "uploaded" ? "Loaded" : "Empty"}</ToneBadge>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard title="Table join structure" subtitle="How the five files relate without duplicating annual workforce rows">
          <div className="space-y-3 text-xs">
            <pre className="overflow-x-auto rounded-md border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground">{`country.csv (country_id)
  └──< health_system.csv (system_id, country_id, population_thousands)
         ├──< fact_health_performance.csv (system_id + date_id, Quarterly)
         └──< workforce.csv (system_id + survey_year / Q4 date_id, Annual)

date.csv (date_id, year, quarter, pandemic_phase)
  ├──< fact_health_performance.csv (on date_id)
  └──< workforce.csv (on date_id -> Q4 row; joined to performance on system_id + year)`}</pre>
            <p className="text-muted-foreground">
              Country and multi-region averages use population weights: <span className="font-mono text-foreground">sum(metric × population_thousands) / sum(population_thousands)</span> over non-missing values.
            </p>
          </div>
        </ChartCard>

        <ChartCard title="Data quality & limitations" subtitle="Automated checks on the currently active dataset">
          <div className="space-y-2 text-xs">
            <div className="divide-y rounded-md border">
              {quality.map((q) => (
                <div key={q.key} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                  <span className="font-mono text-[11px] font-medium text-foreground">{q.fileName}</span>
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground tabular">
                    <span>Missing: <strong className="text-foreground">{q.missingCells}</strong> ({formatNumber(q.missingPct, 1)}%)</span>
                    <span>Duplicate IDs: <strong className="text-foreground">{q.duplicateIds}</strong></span>
                  </div>
                </div>
              ))}
            </div>
            <ul className="list-disc space-y-1 pl-4 pt-1 text-[11px] text-muted-foreground">
              <li>Review source definitions and coverage when comparing regions.</li>
              <li>Mortality and prevalence rates are crude (not age-adjusted); spending is annualised current USD (not PPP-adjusted).</li>
              <li>Annual workforce surveys are never expanded onto quarterly rows.</li>
            </ul>
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Metric dictionary" subtitle="All 18 performance and workforce indicators" sourceNote="Matches the exact column names validated on CSV import">
        <DataTable
          rows={metricRows}
          columns={dictCols}
          getRowKey={(m) => m.key}
          searchPlaceholder="Search indicator or column…"
          searchText={(m) => `${m.label} ${m.key} ${m.source} ${m.description}`}
          pageSize={18}
        />
      </ChartCard>

      <section className="rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Future optional external sources</h2>
          <ToneBadge tone="neutral">Not connected</ToneBadge>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {EXTERNAL_SOURCES.map((s) => (
            <div key={s.name} className="rounded-md border bg-muted/30 p-3 text-xs">
              <div className="font-medium text-foreground">{s.name}</div>
              <div className="mt-1 text-muted-foreground">{s.scope}</div>
            </div>
          ))}
        </div>
      </section>
      <LabelKey items={[
        { label: "Quarterly", description: "one record per quarter" },
        { label: "Annual", description: "one workforce survey year" },
        { label: "Weighted mean", description: "average weighted by population" },
        { label: "Missing", description: "blank indicator cells" },
      ]} />
    </div>
  );
}
