import type { ReactElement, ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { ResponsiveContainer } from "recharts";
import type { MetricKey } from "@/lib/data/metrics";
import { cn } from "@/lib/utils";
import { MetricInfo } from "./MetricInfo";

export const CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"] as const;

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "6px",
  fontSize: "12px",
  color: "var(--popover-foreground)",
  boxShadow: "none",
};

export const CHART_AXIS_TICK = { fontSize: 11, fill: "var(--muted-foreground)" };

export function ChartBox({ height = 260, children }: { height?: number; children: ReactElement }) {
  return (
    <div style={{ height }} className="w-full min-w-0">
      <ClientOnly fallback={<div style={{ height }} className="w-full rounded bg-muted/40" />}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          {children}
        </ResponsiveContainer>
      </ClientOnly>
    </div>
  );
}

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  metric?: MetricKey;
  action?: ReactNode;
  sourceNote?: string;
  className?: string;
  children: ReactNode;
}

export function ChartCard({ title, subtitle, metric, action, sourceNote, className, children }: ChartCardProps) {
  return (
    <section className={cn("flex flex-col rounded-lg border bg-card", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-semibold text-foreground">{title}</h2>
            {metric && <MetricInfo metric={metric} />}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
      </div>
      <div className="flex-1 p-4">{children}</div>
      {sourceNote && (
        <div className="border-t bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
          {sourceNote}
        </div>
      )}
    </section>
  );
}