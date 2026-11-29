import { Link } from "@tanstack/react-router";
import { ArrowRight, Copy } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Tooltip as ReTooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { ChartBox, CHART_AXIS_TICK, CHART_COLORS, CHART_TOOLTIP_STYLE, ChartCard } from "@/components/app/ChartCard";
import { Button } from "@/components/ui/button";
import { insightToText, type InsightResult } from "@/lib/ai/insights";
import { formatValue, METRICS } from "@/lib/data/metrics";
import { ToneBadge } from "./StatusBadge";

export function InsightCard({
  insight,
  compact = false,
  onFollowUp,
}: {
  insight: InsightResult;
  compact?: boolean;
  onFollowUp?: (question: string) => void;
}) {
  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(insightToText(insight));
      toast.success("Insight summary copied to clipboard.");
    } catch {
      toast.error("Could not copy to clipboard in this browser.");
    }
  };

  return (
    <article className="flex flex-col justify-between rounded-lg border bg-card p-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ToneBadge tone={insight.mode === "rules" ? "amber" : "teal"}>
            {insight.mode === "rules" ? "Rule-based" : "AI insight"}
          </ToneBadge>
          {!compact && (
            <Button variant="ghost" size="sm" onClick={copySummary} className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground">
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy summary
            </Button>
          )}
        </div>
        <div>
          {!compact && <div className="text-xs font-medium text-muted-foreground">{insight.question}</div>}
          <p className="mt-1 text-sm leading-relaxed font-medium text-foreground">{insight.summary}</p>
          <div className="mt-1.5 text-[11px] text-muted-foreground">
            {insight.geography} · {insight.period}
          </div>
        </div>
        {!compact && insight.observations.length > 0 && (
          <ul className="space-y-1 border-t pt-2.5 text-xs text-muted-foreground">
            {insight.observations.map((o, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-primary">•</span>
                <span>{o}</span>
              </li>
            ))}
          </ul>
        )}
        {insight.supporting_metrics.length > 0 && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {insight.supporting_metrics.slice(0, compact ? 2 : 4).map((m, i) => (
              <div key={i} className="rounded-md border bg-muted/40 px-2.5 py-2">
                <div className="truncate text-[11px] text-muted-foreground">{m.label}</div>
                <div className="mt-0.5 text-sm font-semibold text-foreground tabular">{m.value}</div>
              </div>
            ))}
          </div>
        )}
        {!compact && insight.charts && insight.charts.length > 0 && (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            {insight.charts.map((chart) => (
              <ChartCard key={chart.field} title={chart.title} subtitle={chart.subtitle} metric={chart.field} sourceNote="Calculated from the saved records and current filters">
                <ChartBox height={Math.max(150, chart.data.length * 34)}>
                  <BarChart data={chart.data} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={116}
                      tick={CHART_AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value: string) => value.length > 18 ? `${value.slice(0, 17)}…` : value}
                    />
                    <ReTooltip
                      cursor={{ fill: "var(--muted)" }}
                      contentStyle={CHART_TOOLTIP_STYLE}
                      labelFormatter={(_, payload) => (payload?.[0]?.payload as { detail?: string } | undefined)?.detail ?? ""}
                      formatter={(value) => [formatValue(Number(value), chart.field), METRICS[chart.field].label]}
                    />
                    <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[0, 3, 3, 0]} isAnimationActive={false} />
                  </BarChart>
                </ChartBox>
              </ChartCard>
            ))}
          </div>
        )}
        {insight.caveats.length > 0 && (
          <div className="rounded-md border border-warning/35 bg-warning-soft/60 px-3 py-2 text-[11px] text-warning-foreground">
            {compact ? insight.caveats[0] : insight.caveats.join(" ")}
          </div>
        )}
        {!compact && onFollowUp && insight.recommended_questions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] text-muted-foreground">Follow-up:</span>
            {insight.recommended_questions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onFollowUp(q)}
                className="rounded-md border bg-background px-2 py-1 text-[11px] text-foreground transition-colors hover:bg-muted"
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between border-t pt-2.5">
        <Link to={insight.link.to} search={(prev) => prev} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          {insight.link.label}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
