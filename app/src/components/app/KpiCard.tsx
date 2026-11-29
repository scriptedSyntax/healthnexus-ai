import { METRICS, formatNumber, formatValue, type MetricKey } from "@/lib/data/metrics";
import { cn } from "@/lib/utils";
import { MetricInfo } from "./MetricInfo";

export interface KpiCardProps {
  label: string;
  metric: MetricKey;
  value: number | null;
  change?: number | null;
  changeLabel?: string;
  context?: string;
  grain?: "Quarterly" | "Annual";
}

export function KpiCard({ label, metric, value, change, changeLabel, context, grain }: KpiCardProps) {
  const def = METRICS[metric];
  const hasChange = change != null && Number.isFinite(change) && Math.abs(change) >= 0.005;
  const isAdverse =
    hasChange &&
    ((def.direction === "higher-worse" && change > 0) || (def.direction === "higher-better" && change < 0));
  const isFavourable =
    hasChange &&
    ((def.direction === "higher-worse" && change < 0) || (def.direction === "higher-better" && change > 0));

  const sign = change != null && change > 0 ? "+" : "";
  const deltaText =
    change == null
      ? null
      : metric === "health_spend_per_capita_usd"
        ? `${sign}$${formatNumber(change, 0)}`
        : `${sign}${formatNumber(change, def.decimals)}${def.shortUnit === "%" ? " pp" : ` ${def.shortUnit}`}`;

  return (
    <div className="flex flex-col justify-between rounded-lg border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          <MetricInfo metric={metric} />
        </div>
        {grain === "Annual" && (
          <span className="rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">Annual</span>
        )}
      </div>
      <div className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground tabular">
        {formatValue(value, metric)}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
        <span className="text-muted-foreground">{context ?? def.unit}</span>
        {deltaText && (
          <span className={cn("font-medium tabular", isAdverse ? "text-destructive" : isFavourable ? "text-success" : "text-muted-foreground")}>
            {deltaText} {changeLabel ?? ""}
          </span>
        )}
      </div>
    </div>
  );
}