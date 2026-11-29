import type { ScreeningLevel } from "@/lib/analytics/aggregate";
import { cn } from "@/lib/utils";

const LEVEL_STYLES: Record<ScreeningLevel, { label: string; dot: string; box: string }> = {
  review: { label: "Review", dot: "bg-destructive", box: "border-destructive/30 bg-destructive-soft text-destructive" },
  watch: { label: "Watch", dot: "bg-warning", box: "border-warning/40 bg-warning-soft text-warning-foreground" },
  ok: { label: "Within threshold", dot: "bg-success", box: "border-success/30 bg-success-soft text-success" },
};

export function StatusBadge({ level, label, className }: { level: ScreeningLevel; label?: string; className?: string }) {
  const s = LEVEL_STYLES[level];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap", s.box, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} aria-hidden />
      {label ?? s.label}
    </span>
  );
}

export function ToneBadge({ tone = "neutral", children, className }: { tone?: "neutral" | "teal" | "amber" | "red" | "green"; children: React.ReactNode; className?: string }) {
  const styles = {
    neutral: "border-border bg-muted text-muted-foreground",
    teal: "border-primary/30 bg-accent text-accent-foreground",
    amber: "border-warning/40 bg-warning-soft text-warning-foreground",
    red: "border-destructive/30 bg-destructive-soft text-destructive",
    green: "border-success/30 bg-success-soft text-success",
  };
  return <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap", styles[tone], className)}>{children}</span>;
}