import { RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PHASES } from "@/lib/data/phases";
import { useDataState } from "@/lib/data/store";
import { sortDates } from "@/lib/analytics/scope";
import type { FilterKey } from "@/lib/filters";
import { useFilters } from "@/lib/use-filters";

const ALL = "__all__";

export function FilterBar({ fields }: { fields: FilterKey[] }) {
  const { dataset } = useDataState();
  const { filters, setFilters, reset } = useFilters();
  const dates = sortDates(dataset.dates);

  const whoOptions = [...new Set(dataset.countries.map((c) => c.who_region).filter(Boolean))].sort();
  const incomeOptions = [...new Set(dataset.countries.map((c) => c.income_group).filter(Boolean))].sort();
  const modelOptions = [...new Set(dataset.countries.map((c) => c.healthcare_model).filter(Boolean))].sort();
  const areaOptions = [...new Set(dataset.systems.map((s) => s.area_type).filter(Boolean))].sort();
  const countries = [...dataset.countries].sort((a, b) => a.country_name.localeCompare(b.country_name));
  const systems = dataset.systems
    .filter((s) => filters.country == null || s.country_id === filters.country)
    .sort((a, b) => a.system_name.localeCompare(b.system_name));

  const activeChips: Array<{ key: FilterKey; label: string }> = [];
  if (filters.country != null) {
    const name = dataset.countries.find((c) => c.country_id === filters.country)?.country_name ?? `Country ${filters.country}`;
    activeChips.push({ key: "country", label: `Country: ${name}` });
  }
  if (filters.system != null) {
    const name = dataset.systems.find((s) => s.system_id === filters.system)?.system_name ?? `Region ${filters.system}`;
    activeChips.push({ key: "system", label: `Region: ${name}` });
  }
  if (filters.who) activeChips.push({ key: "who", label: `WHO: ${filters.who}` });
  if (filters.income) activeChips.push({ key: "income", label: `Income: ${filters.income}` });
  if (filters.model) activeChips.push({ key: "model", label: `Model: ${filters.model}` });
  if (filters.area) activeChips.push({ key: "area", label: `Area: ${filters.area}` });
  if (filters.phase) activeChips.push({ key: "phase", label: `Phase: ${filters.phase}` });
  if (filters.from != null) {
    const d = dates.find((x) => x.date_id === filters.from)?.year_quarter ?? String(filters.from);
    activeChips.push({ key: "from", label: `From: ${d}` });
  }
  if (filters.to != null) {
    const d = dates.find((x) => x.date_id === filters.to)?.year_quarter ?? String(filters.to);
    activeChips.push({ key: "to", label: `To: ${d}` });
  }

  const has = (k: FilterKey) => fields.includes(k);

  return (
    <div className="mb-5 rounded-lg border bg-card px-3.5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        {has("country") && (
          <Select
            value={filters.country != null ? String(filters.country) : ALL}
            onValueChange={(v) => setFilters({ country: v === ALL ? undefined : Number(v), system: undefined })}
          >
            <SelectTrigger className="h-8 w-[165px] text-xs" aria-label="Filter by country">
              <SelectValue placeholder="All countries" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All countries</SelectItem>
              {countries.map((c) => (
                <SelectItem key={c.country_id} value={String(c.country_id)}>{c.country_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {has("system") && (
          <Select
            value={filters.system != null ? String(filters.system) : ALL}
            onValueChange={(v) => setFilters({ system: v === ALL ? undefined : Number(v) })}
          >
            <SelectTrigger className="h-8 w-[180px] text-xs" aria-label="Filter by region">
              <SelectValue placeholder="All regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All regions</SelectItem>
              {systems.map((s) => (
                <SelectItem key={s.system_id} value={String(s.system_id)}>{s.system_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {has("who") && (
          <Select value={filters.who ?? ALL} onValueChange={(v) => setFilters({ who: v === ALL ? undefined : v })}>
            <SelectTrigger className="h-8 w-[155px] text-xs" aria-label="Filter by WHO region">
              <SelectValue placeholder="All WHO regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All WHO regions</SelectItem>
              {whoOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        {has("income") && (
          <Select value={filters.income ?? ALL} onValueChange={(v) => setFilters({ income: v === ALL ? undefined : v })}>
            <SelectTrigger className="h-8 w-[160px] text-xs" aria-label="Filter by income group">
              <SelectValue placeholder="All income groups" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All income groups</SelectItem>
              {incomeOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        {has("model") && (
          <Select value={filters.model ?? ALL} onValueChange={(v) => setFilters({ model: v === ALL ? undefined : v })}>
            <SelectTrigger className="h-8 w-[185px] text-xs" aria-label="Filter by healthcare model">
              <SelectValue placeholder="All health models" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All health models</SelectItem>
              {modelOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        {has("area") && (
          <Select value={filters.area ?? ALL} onValueChange={(v) => setFilters({ area: v === ALL ? undefined : v })}>
            <SelectTrigger className="h-8 w-[140px] text-xs" aria-label="Filter by area type">
              <SelectValue placeholder="All areas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All area types</SelectItem>
              {areaOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        {has("phase") && (
          <Select value={filters.phase ?? ALL} onValueChange={(v) => setFilters({ phase: v === ALL ? undefined : v })}>
            <SelectTrigger className="h-8 w-[155px] text-xs" aria-label="Filter by pandemic phase">
              <SelectValue placeholder="All phases" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All phases</SelectItem>
              {PHASES.map((p) => <SelectItem key={p.key} value={p.key}>{p.key}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        {has("from") && (
          <Select value={filters.from != null ? String(filters.from) : ALL} onValueChange={(v) => setFilters({ from: v === ALL ? undefined : Number(v) })}>
            <SelectTrigger className="h-8 w-[130px] text-xs" aria-label="From quarter">
              <SelectValue placeholder="From quarter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>From: Start</SelectItem>
              {dates.map((d) => <SelectItem key={d.date_id} value={String(d.date_id)}>{d.year_quarter}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        {has("to") && (
          <Select value={filters.to != null ? String(filters.to) : ALL} onValueChange={(v) => setFilters({ to: v === ALL ? undefined : Number(v) })}>
            <SelectTrigger className="h-8 w-[130px] text-xs" aria-label="To quarter">
              <SelectValue placeholder="To quarter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>To: Latest</SelectItem>
              {dates.map((d) => <SelectItem key={d.date_id} value={String(d.date_id)}>{d.year_quarter}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        {activeChips.length > 0 && (
          <Button variant="ghost" size="sm" onClick={reset} className="ml-auto h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground">
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset filters
          </Button>
        )}
      </div>
      {activeChips.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t pt-2.5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setFilters({ [chip.key]: undefined })}
              className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground transition-colors hover:bg-accent/70"
            >
              {chip.label}
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}