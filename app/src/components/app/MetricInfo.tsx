import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { METRICS, type MetricKey } from "@/lib/data/metrics";

export function MetricInfo({ metric }: { metric: MetricKey }) {
  const def = METRICS[metric];
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex h-4 w-4 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          aria-label={`About ${def.label}`}
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs border bg-popover p-3 text-xs text-popover-foreground shadow-none">
        <div className="font-medium text-foreground">{def.label}</div>
        <p className="mt-1 leading-relaxed text-muted-foreground">{def.description}</p>
        <div className="mt-2 space-y-0.5 border-t pt-2 text-[11px] text-muted-foreground">
          <div>Unit: <span className="text-foreground">{def.unit}</span></div>
          <div>Grain: <span className="text-foreground">{def.grain}</span></div>
          {def.note && <div className="pt-1 text-warning-foreground">{def.note}</div>}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
