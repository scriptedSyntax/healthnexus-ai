import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, History as HistoryIcon, LoaderCircle, Sparkles, Trash2 } from "lucide-react";
import { FilterBar } from "@/components/app/FilterBar";
import { InsightCard } from "@/components/app/InsightCard";
import { PageHeader } from "@/components/app/PageHeader";
import { LabelKey } from "@/components/app/LabelKey";
import { ToneBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InsightResult } from "@/lib/ai/insights";
import { useScope } from "@/lib/use-filters";

export const Route = createFileRoute("/ai-insights")({
  head: () => ({ meta: [{ title: "AI Insights — HealthNexus AI" }, { name: "description", content: "AI Insights in HealthNexus AI." }, { property: "og:title", content: "AI Insights — HealthNexus AI" }, { property: "og:description", content: "AI Insights in HealthNexus AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AiInsightsPage,
});

const SUGGESTED = [
  "Which regions show the highest capacity pressure?",
  "How do vacancy rates relate to elective waits in 2024?",
  "How did elective waits change before and after the pandemic?",
  "What should a planner investigate first relative to pre-pandemic baseline?",
];
const HISTORY_STORAGE_KEY = "healthnexus.ai-insights-history.v1";
const HISTORY_LIMIT = 30;

type AiStreamEvent =
  | { type: "progress"; message: string }
  | { type: "result"; result: InsightResult }
  | { type: "error"; error: string };

function isInsightResult(value: unknown): value is InsightResult {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<InsightResult>;
  return typeof item.id === "string"
    && typeof item.question === "string"
    && typeof item.summary === "string"
    && typeof item.geography === "string"
    && typeof item.period === "string"
    && typeof item.generatedAt === "string"
    && Array.isArray(item.observations)
    && Array.isArray(item.supporting_metrics)
    && Array.isArray(item.caveats)
    && Array.isArray(item.recommended_questions)
    && typeof item.link === "object"
    && item.link !== null;
}

function AiInsightsPage() {
  const scope = useScope();
  const [status, setStatus] = useState<"checking" | "connected" | "unavailable">("checking");
  const [prompt, setPrompt] = useState("");
  const [history, setHistory] = useState<InsightResult[]>([]);
  const [activeResultId, setActiveResultId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyReady, setHistoryReady] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) ?? "[]");
      const loaded = Array.isArray(saved) ? saved.filter(isInsightResult).slice(0, HISTORY_LIMIT) : [];
      setHistory(loaded);
      setActiveResultId(loaded[0]?.id ?? null);
    } catch {
      setHistory([]);
      setActiveResultId(null);
    } finally {
      setHistoryReady(true);
    }
  }, []);

  useEffect(() => {
    if (!historyReady) return;
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, HISTORY_LIMIT)));
    } catch {
      // History remains available for this page session if browser storage is unavailable.
    }
  }, [history, historyReady]);

  useEffect(() => {
    let active = true;
    void fetch("/api/ai", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not check AI status.");
        return response.json() as Promise<{ configured?: boolean }>;
      })
      .then((body) => {
        if (active) setStatus(body.configured ? "connected" : "unavailable");
      })
      .catch(() => {
        if (active) setStatus("unavailable");
      });
    return () => { active = false; };
  }, []);

  const run = async (question: string) => {
    const q = question.trim();
    if (!q || generating || status !== "connected") return;
    setGenerating(true);
    setProgressMessage("Preparing your question");
    setError("");
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, filters: scope.filters }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? "The AI could not answer this question.");
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error("The browser could not read AI progress updates.");

      const decoder = new TextDecoder();
      let buffer = "";
      let result: InsightResult | null = null;
      const handleLine = (line: string) => {
        if (!line.trim()) return;
        const event = JSON.parse(line) as AiStreamEvent;
        if (event.type === "progress") setProgressMessage(event.message);
        else if (event.type === "result") result = event.result;
        else if (event.type === "error") throw new Error(event.error);
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          buffer += decoder.decode(value, { stream: !done });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          lines.forEach(handleLine);
          if (done) break;
        }
        handleLine(buffer);
      } finally {
        reader.releaseLock();
      }

      if (!result) throw new Error("The AI stream ended before an answer arrived.");
      setHistory((prev) => [result!, ...prev.filter((item) => item.id !== result!.id)].slice(0, HISTORY_LIMIT));
      setActiveResultId(result!.id);
      setHistoryOpen(false);
      setPrompt("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The AI could not answer this question.");
    } finally {
      setGenerating(false);
      setProgressMessage("");
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    run(prompt);
  };

  const statusBadge = status === "connected"
    ? <ToneBadge tone="green"><Sparkles className="h-3 w-3" /> AI configured</ToneBadge>
    : status === "unavailable"
      ? <ToneBadge tone="amber">AI not configured</ToneBadge>
      : <ToneBadge tone="neutral">Checking AI</ToneBadge>;
  const activeResult = history.find((item) => item.id === activeResultId) ?? history[0] ?? null;

  const clearHistory = () => {
    setHistory([]);
    setActiveResultId(null);
    setHistoryOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Insights"
        subtitle="Ask about saved health-system records. Answers use calculated metrics for the current filters."
        action={statusBadge}
      />
      <FilterBar fields={["country", "who", "income", "model", "area", "from", "to", "phase"]} />

      <section className="rounded-lg border bg-card p-4">
        <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask about capacity, workforce, outcomes, or spending…"
            className="h-9 flex-1 text-sm"
            aria-label="Insight question"
          />
          <Button type="submit" size="sm" className="h-9 px-4" disabled={!prompt.trim() || generating || status !== "connected"}>
            {generating ? <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
            {generating ? "Thinking…" : "Ask AI"}
          </Button>
        </form>
        {generating && <p role="status" aria-live="polite" className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
          {progressMessage}
        </p>}
        <div className="mt-3">
          <Button type="button" variant="outline" size="sm" className="h-8" aria-expanded={historyOpen} onClick={() => setHistoryOpen((open) => !open)}>
            <HistoryIcon className="h-3.5 w-3.5" />
            History ({history.length})
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${historyOpen ? "rotate-180" : ""}`} />
          </Button>
          {historyOpen && <div className="mt-2 overflow-hidden rounded-md border bg-background">
            <div className="flex items-center justify-between border-b px-3 py-2">
              <span className="text-xs text-muted-foreground">Saved in this browser</span>
              {history.length > 0 && <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground" onClick={clearHistory}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </Button>}
            </div>
            {history.length === 0 ? <p className="px-3 py-3 text-xs text-muted-foreground">Your questions will appear here.</p> : (
              <div className="max-h-64 divide-y overflow-y-auto">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={activeResult?.id === item.id ? "true" : undefined}
                    onClick={() => { setActiveResultId(item.id); setHistoryOpen(false); setError(""); }}
                    className={`block w-full px-3 py-2.5 text-left transition-colors hover:bg-accent ${activeResult?.id === item.id ? "bg-accent/60" : ""}`}
                  >
                    <span className="block truncate text-xs font-medium text-foreground">{item.question}</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{item.period} · {new Date(item.generatedAt).toLocaleString()}</span>
                  </button>
                ))}
              </div>
            )}
          </div>}
        </div>
        {status === "unavailable" && <p className="mt-2 text-xs text-muted-foreground">AI is not configured. Add the AI service settings to the server environment.</p>}
        {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-muted-foreground">Suggested:</span>
          {SUGGESTED.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void run(q)}
              disabled={status !== "connected" || generating}
              className="rounded-md border bg-muted/40 px-2.5 py-1 text-left text-xs text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {!activeResult ? (
        <div className="rounded-lg border bg-card px-6 py-10 text-center text-xs text-muted-foreground">
          Pick a suggested question above or type your own to generate a structured, caveat-labelled summary for <span className="font-medium text-foreground">{scope.geographyLabel}</span> ({scope.periodLabel}).
        </div>
      ) : (
        <div className="space-y-4">
          <InsightCard key={activeResult.id} insight={activeResult} onFollowUp={run} />
        </div>
      )}
      <LabelKey items={[
        { label: "Current filters", description: "limit records used in answers" },
        { label: "Dataset evidence", description: "calculated from saved records" },
        { label: "Association", description: "a relationship, not proof of cause" },
      ]} />
    </div>
  );
}
