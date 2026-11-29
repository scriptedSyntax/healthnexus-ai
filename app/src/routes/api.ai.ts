import { createHmac } from "node:crypto";
import { env } from "node:process";
import { createFileRoute } from "@tanstack/react-router";
import { buildScope } from "@/lib/analytics/scope";
import { validateFilters, type Filters } from "@/lib/filters";
import { buildLlmPayload, type InsightResult, type LlmPayload } from "@/lib/ai/insights";
import { formatValue, METRICS, type MetricKey } from "@/lib/data/metrics";
import type { Dataset } from "@/lib/data/types";
import { consumeAiRequest, isStorageConfigured, listStoredFiles } from "@/lib/server/storage";

const JSON_HEADERS = { "Cache-Control": "no-store" };
const QUESTION_LIMIT = 1000;
const MODEL = env["CLOUDFLARE_AI_MODEL"] || "@cf/zai-org/glm-4.7-flash";
const SYSTEM_PROMPT = "You are HealthNexus AI. Use only the supplied saved-dataset evidence; do not use outside facts, invent values or places, claim causation, or give clinical advice. User JSON uses g=geography, p=period, d=[metric, definition, note] rows, and e=[id, metric, value, geography override or null, period override or null] rows. Return only JSON with summary, observations, evidence_ids, recommended_questions. Keep the summary to one sentence and other text brief. Support factual claims with supplied evidence IDs only. If evidence is insufficient, say so and return no IDs. Keep prose free of digits and place names; the UI displays exact values.";

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    observations: { type: "array", items: { type: "string" }, maxItems: 3 },
    evidence_ids: { type: "array", items: { type: "string" }, maxItems: 4 },
    recommended_questions: { type: "array", items: { type: "string" }, maxItems: 3 },
  },
  required: ["summary", "observations", "evidence_ids", "recommended_questions"],
  additionalProperties: false,
} as const;
const RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: { name: "healthnexus_insight", schema: RESPONSE_SCHEMA },
} as const;

function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status, headers: JSON_HEADERS });
}

function getDataset(rows: Awaited<ReturnType<typeof listStoredFiles>>): Dataset | null {
  const files = new Map(rows.map((row) => [row.file_key, row.parsed_rows]));
  const country = files.get("country");
  const date = files.get("date");
  const healthSystem = files.get("health_system");
  const performance = files.get("fact_health_performance");
  const workforce = files.get("workforce");
  if (!country || !date || !healthSystem || !performance || !workforce) return null;
  return {
    countries: country as Dataset["countries"],
    dates: date as Dataset["dates"],
    systems: healthSystem as Dataset["systems"],
    performance: performance as Dataset["performance"],
    workforce: workforce as Dataset["workforce"],
  };
}

function readFilters(value: unknown): Filters {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return validateFilters(value as Record<string, unknown>);
}

function safeText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLength);
}

function providerErrorMessage(body: unknown) {
  if (!body || typeof body !== "object") return "No provider error details";
  const record = body as { errors?: unknown; error?: unknown };
  if (Array.isArray(record.errors)) {
    const messages = record.errors.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const error = item as { code?: unknown; message?: unknown };
      if (typeof error.message !== "string") return [];
      return [`${typeof error.code === "number" ? `${error.code}: ` : ""}${error.message}`];
    });
    if (messages.length) return messages.join("; ").slice(0, 500);
  }
  return typeof record.error === "string" ? record.error.slice(0, 500) : "No provider error details";
}

function linkForQuestion(question: string): InsightResult["link"] {
  const q = question.toLowerCase();
  if (/workforce|staff|vacanc|burnout|doctor|nurse/.test(q)) return { to: "/workforce", label: "Open Workforce Intelligence" };
  if (/outcome|mortality|readmission|disease|diabetes|cancer/.test(q)) return { to: "/outcomes", label: "Open Health Outcomes & Disease" };
  if (/spend|finance|cost|expenditure|budget/.test(q)) return { to: "/finance", label: "Open Spending & Resource Efficiency" };
  if (/resilien|recover|pandemic|phase/.test(q)) return { to: "/resilience", label: "Open Resilience & Recovery" };
  if (/capacity|icu|emergency|wait|bed|pressure/.test(q)) return { to: "/capacity", label: "Open Capacity & Service Delivery" };
  return { to: "/analytics", label: "Open Country & Regional Explorer" };
}

function buildInsightCharts(payload: LlmPayload) {
  return payload.dictionary.slice(0, 2).flatMap(({ field }) => {
    const metric = field as MetricKey;
    const data = payload.metrics
      .filter((item) => item.field === field && item.id.startsWith("region.") && item.value != null)
      .map((item) => {
        const rank = item.id.split(".")[2]?.startsWith("lowest") ? "Lowest" : "Highest";
        const region = item.geography.split(",")[0] || item.geography;
        return {
          label: `${region} (${rank.toLowerCase()})`,
          detail: `${item.geography} · ${rank} selected value`,
          value: item.value!,
        };
      })
      .sort((a, b) => a.value - b.value);

    if (data.length < 2) return [];
    return [{
      field: metric,
      title: `${METRICS[metric].label} by region`,
      subtitle: `Lowest and highest values · ${METRICS[metric].unit}`,
      data,
    }];
  });
}

function parseModelOutput(payload: LlmPayload, body: unknown, question: string, sequence: number): InsightResult {
  const root = body as {
    choices?: Array<{ message?: { content?: unknown } }>;
  };
  const choice = root.choices?.[0];
  const text = choice?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw new Error("The AI response was empty.");
  const parsed = JSON.parse(text) as Record<string, unknown>;
  const summary = safeText(parsed["summary"], 600);
  const observations = Array.isArray(parsed["observations"])
    ? parsed["observations"].map((item) => safeText(item, 240)).filter(Boolean).slice(0, 4)
    : [];
  const recommendedQuestions = Array.isArray(parsed["recommended_questions"])
    ? parsed["recommended_questions"].map((item) => safeText(item, 180)).filter((item) => item && !/\d/.test(item)).slice(0, 4)
    : [];
  const requestedEvidence = Array.isArray(parsed["evidence_ids"])
    ? parsed["evidence_ids"].filter((item): item is string => typeof item === "string")
    : [];
  const available = new Map(payload.metrics.map((item) => [item.id, item]));
  const evidence = [...new Set(requestedEvidence)].map((id) => available.get(id)).filter((item) => item != null).slice(0, 4);

  // Numeric claims remain in the server-calculated evidence cards, not generated prose.
  const unsupportedProse = /\d/.test(summary) || observations.some((item) => /\d/.test(item));
  const hasEvidence = evidence.length > 0;
  const visibleSummary = !hasEvidence
    ? "The saved records do not contain enough matching evidence to answer this question."
    : unsupportedProse || !summary
      ? "The selected records contain the measures shown below. Review these values for the requested comparison."
      : summary;

  return {
    id: `ins-${sequence}`,
    question,
    mode: "llm",
    summary: visibleSummary,
    observations: hasEvidence && !unsupportedProse ? observations : [],
    geography: payload.geography,
    period: payload.period,
    charts: hasEvidence ? buildInsightCharts(payload) : [],
    supporting_metrics: evidence.map((item) => ({
      label: item.grain === "Annual" ? `${item.geography} — ${item.label}` : `${item.geography} — ${item.label}`,
      value: `${formatValue(item.value, item.field as MetricKey)}${item.grain === "Annual" ? ` · ${item.period}` : ""}`,
      field: item.field,
    })),
    source_fields: [...new Set(evidence.map((item) => item.field))],
    caveats: [
      "Values are calculated from the saved records and are not independently verified.",
      "Associations shown here do not establish cause and effect.",
    ],
    recommended_questions: recommendedQuestions,
    link: linkForQuestion(question),
    generatedAt: new Date(sequence).toISOString(),
  };
}

function compactModelContext(payload: LlmPayload) {
  return JSON.stringify({
    q: payload.question,
    g: payload.geography,
    p: payload.period,
    d: payload.dictionary.map(({ field, description, note }) => [field, description, note ?? null]),
    e: payload.metrics.map((item) => [
      item.id,
      item.field,
      item.value,
      item.geography === payload.geography ? null : item.geography,
      item.period === payload.period ? null : item.period,
    ]),
  });
}

function streamAiRequest(request: Request): Response {
  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
  let canceled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(value) { controller = value; },
    cancel() { canceled = true; },
  });
  const send = (event: unknown) => {
    if (canceled) return;
    try { controller?.enqueue(encoder.encode(`${JSON.stringify(event)}\n`)); } catch { canceled = true; }
  };

  void (async () => {
    try {
      const response = await processAiRequest(request, (message) => send({ type: "progress", message }));
      const body = await response.json().catch(() => ({})) as { result?: InsightResult; error?: string };
      if (response.ok && body.result) send({ type: "result", result: body.result });
      else send({ type: "error", error: body.error ?? "The AI could not answer this question." });
    } catch {
      send({ type: "error", error: "The AI could not answer this question." });
    } finally {
      if (!canceled) {
        canceled = true;
        try { controller?.close(); } catch { /* The client may have disconnected. */ }
      }
    }
  })();

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

async function processAiRequest(request: Request, progress: (message: string) => void) {
  progress("Checking app settings");

  const accountId = env["CLOUDFLARE_ACCOUNT_ID"];
  const apiToken = env["CLOUDFLARE_API_TOKEN"];
  if (!accountId || !apiToken) return errorResponse("Set the AI service account and token in the server environment to enable AI Insights.", 503);
  if (!isStorageConfigured()) return errorResponse("Set DATABASE_URL to read the saved datasets.", 503);

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 16 * 1024) return errorResponse("The question request is too large.", 413);

  let body: { question?: unknown; filters?: unknown };
  try {
    const parsedBody: unknown = await request.json();
    if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
      return errorResponse("Send a valid question request.", 400);
    }
    body = parsedBody as { question?: unknown; filters?: unknown };
  } catch {
    return errorResponse("Send a valid question request.", 400);
  }
  const question = safeText(body.question, QUESTION_LIMIT);
  if (question.length < 3) return errorResponse("Enter a question with at least three characters.", 400);

  try {
    progress("Loading saved records");
    const rows = await listStoredFiles();
    const dataset = getDataset(rows);
    if (!dataset) {
      return errorResponse("All five saved datasets are required before asking AI.", 409);
    }
    progress("Applying filters");
    const scope = buildScope(dataset, readFilters(body.filters));
    if (!scope.systems.length || !scope.perf.length) {
      return errorResponse("No saved records match the current filters. Widen the filters and try again.", 422);
    }
    progress("Calculating evidence");
    const payload = buildLlmPayload(scope, question);
    const modelContext = compactModelContext(payload);

    const forwarded = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? "local";
    const clientIp = forwarded.split(",")[0]?.trim() || "local";
    const clientHash = createHmac("sha256", apiToken).update(clientIp).digest("hex");
    if (!(await consumeAiRequest(clientHash, 20))) {
      return errorResponse("This connection has reached its daily AI request limit. Try again tomorrow.", 429);
    }

    const providerStartedAt = Date.now();
    progress("AI is thinking");
    const heartbeat = setInterval(() => {
      const providerElapsedMs = Date.now() - providerStartedAt;
      progress(`AI is thinking (${Math.floor(providerElapsedMs / 1000)}s)`);
    }, 5000);
    let response: Response;
    try {
      response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiToken}` },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: modelContext },
          ],
          response_format: RESPONSE_FORMAT,
          chat_template_kwargs: { enable_thinking: false },
          temperature: 0.2,
          max_completion_tokens: 400,
          stream: false,
        }),
      });
    } finally {
      clearInterval(heartbeat);
    }

    if (!response.ok) {
      const providerBody: unknown = await response.json().catch(() => null);
      console.error("[AI] Provider request failed", { status: response.status, details: providerErrorMessage(providerBody) });
      if (response.status === 429) return errorResponse("The AI provider's free daily allowance is temporarily exhausted. Try again later.", 429);
      if (response.status === 401 || response.status === 403) {
        return errorResponse("The AI service rejected its credentials. Check the server-side AI settings and permissions.", 502);
      }
      return errorResponse("The AI service could not answer right now. Check its server-side settings and permissions.", 502);
    }
    const modelResponse: unknown = await response.json();
    progress("Finishing the answer");
    const result = parseModelOutput(payload, modelResponse, question, Date.now());
    return Response.json({ result }, { headers: JSON_HEADERS });
  } catch (error) {
    console.error("[AI] Request failed", error);
    if (error instanceof Error && error.message === "The AI response was empty.") {
      return errorResponse("The AI service returned an empty answer. Please try again.", 502);
    }
    if (error instanceof SyntaxError) {
      return errorResponse("The AI service returned an unreadable answer. Please try again.", 502);
    }
    return errorResponse("The AI insight could not be generated. Check the database and AI service settings, then try again.", 503);
  }
}

export const Route = createFileRoute("/api/ai")({
  server: {
    handlers: {
      GET: async () => Response.json({
        configured: Boolean(env["CLOUDFLARE_ACCOUNT_ID"] && env["CLOUDFLARE_API_TOKEN"]),
        model: MODEL,
      }, { headers: JSON_HEADERS }),
      POST: ({ request }) => streamAiRequest(request),
    },
  },
});
