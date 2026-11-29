import { Link } from "@tanstack/react-router";
import { useDataState } from "@/lib/data/store";
import { cn } from "@/lib/utils";

export function DataStatusBadge({ className }: { className?: string }) {
  const { source, dataset, validCount, loading } = useDataState();
  const years = dataset.dates.map((date) => date.year);
  const range = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "";
  const label = loading
    ? "Loading saved data"
    : source === "uploaded"
      ? `Saved dataset${range ? ` · ${range}` : ""}`
      : validCount > 0
        ? `${validCount}/5 files uploaded`
        : "No data uploaded";

  return (
    <Link
      to="/data-methodology"
      className={cn("inline-flex items-center gap-2 rounded-md border border-sidebar-border bg-background/70 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring", className)}
      title="About the data"
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", source === "uploaded" ? "bg-success" : "bg-primary")} aria-hidden />
      <span className="whitespace-nowrap">Health data</span>
      <span className="hidden whitespace-nowrap font-medium text-foreground sm:inline">· {label}</span>
    </Link>
  );
}
